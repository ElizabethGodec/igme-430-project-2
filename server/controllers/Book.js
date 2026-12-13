const models = require('../models');
const Book = models.Book;

//cleans up custom tags and removes empty or duplicate entries
const normalizeTags = (tags) => {
    if (typeof tags !== 'string') {
        return [];
    }

    return [...new Set(
        tags.split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
    )];
};

//validates custom ratings against the user's saved categories
const normalizeCustomRatings = async (ratings, owner) => {
    if (ratings === undefined) {
        return [];
    }

    if (!Array.isArray(ratings)) {
        return null;
    }

    const account = await models.Account.findById(owner);

    if (!account) {
        return null;
    }

    const validIds = new Set(
        account.ratingCategories.map(
            (category) => category._id.toString(),
        ),
    );

    const usedIds = new Set();
    const result = [];

    for (const item of ratings) {
        if (!item || typeof item.categoryId !== 'string'
            || !validIds.has(item.categoryId)
            || usedIds.has(item.categoryId)
            || !Number.isInteger(item.rating)
            || item.rating < 1 || item.rating > 5) {
            return null;
        }

        usedIds.add(item.categoryId);

        result.push({
            categoryId: item.categoryId,
            rating: item.rating,
        });
    }

    return result;
};

//rebnders the user's personal livrary page
const libraryPage = async (req, res) => {
    return res.render('app');
};

//creates abnd saves a book belonging to the current user
const addBook = async (req, res) => {
    if (typeof req.body.title !== 'string'
        || !req.body.title.trim()
        || typeof req.body.author !== 'string'
        || !req.body.author.trim()) {
        return res.status(400).json({ error: 'Title and author are required!' });
    }

    const bookData = {
        title: req.body.title,
        author: req.body.author,
        genre: req.body.genre,
        tags: normalizeTags(req.body.tags),
        status: req.body.status,
        rating: req.body.rating,
        owner: req.session.account._id,
    };

    try {
        const customRatings = await normalizeCustomRatings(
            req.body.customRatings,
            req.session.account._id,
        );

        if (customRatings === null) {
            return res.status(400).json({
                error: 'Invalid custom ratings!',
            });
        }

        bookData.customRatings = customRatings;

        const newBook = new Book(bookData);
        await newBook.save();
        return res.status(201).json({
            title: newBook.title,
            author: newBook.author,
            genre: newBook.genre,
            status: newBook.status,
            rating: newBook.rating,
            tags: newBook.tags,
            customRatings: newBook.customRatings,
        });
    } catch (err) {
        if (err.name === 'ValidationError') {
            return res.status(400).json({
                error: 'Invalid book information!',
            });
        }
        if (err.code === 11000) {
            return res.status(400).json({ error: 'Book already exists!' });
        }
        return res.status(500).json({ error: 'An error occurred adding the book!' });
    }
};

//retrieves, filters, and sorts books
const getBooks = async (req, res) => {
    try {
        const owner = req.session.account._id;
        const query = { owner };

        const validStatuses = [
            'Want to Read',
            'Currently Reading',
            'Finished',
            'DNF',
        ];

        // filter by reading status
        if (req.query.status && req.query.status !== 'All') {
            if (!validStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    error: 'Invalid reading status!',
                });
            }

            query.status = req.query.status;
        }

        // Filter by genre
        if (req.query.genre && req.query.genre !== 'All') {
            if (typeof req.query.genre !== 'string') {
                return res.status(400).json({
                    error: 'Invalid genre!',
                });
            }

            query.genre = req.query.genre;
        }

        // retrieve all available genres
        const genres = await Book.distinct('genre', { owner });

        const docs = await Book.find(query)
            .select('title author genre tags status rating customRatings createdDate')
            .lean()
            .exec();

        // sort the filtered books
        switch (req.query.sort) {
            case 'oldest':
                docs.sort((a, b) =>
                    new Date(a.createdDate) - new Date(b.createdDate));
                break;

            case 'titleAZ':
                docs.sort((a, b) => a.title.localeCompare(b.title));
                break;

            case 'titleZA':
                docs.sort((a, b) => b.title.localeCompare(a.title));
                break;

            case 'highestRated':
                docs.sort((a, b) =>
                    (b.rating ?? -1) - (a.rating ?? -1));
                break;

            case 'lowestRated':
                docs.sort((a, b) =>
                    (a.rating ?? 6) - (b.rating ?? 6));
                break;

            default:
                docs.sort((a, b) =>
                    new Date(b.createdDate) - new Date(a.createdDate));
        }

        return res.json({
            books: docs,
            genres: genres.filter(Boolean).sort((a, b) =>
                a.localeCompare(b)),
        });
    } catch {
        return res.status(500).json({
            error: 'Error retrieving books!',
        });
    }
};

const deleteBook = async (req, res) => {
    if (!req.body.id) {
        return res.status(400).json({ error: 'Book ID is required!' });
    }

    try {
        const query = {
            _id: req.body.id,
            owner: req.session.account._id,
        };

        const deletedBook = await Book.findOneAndDelete(query);

        if (!deletedBook) {
            return res.status(404).json({ error: 'Book not found!' });
        }

        return res.status(200).json({ message: 'Book deleted successfully!' });
    } catch {
        return res.status(500).json({ error: 'Error deleting book!' });
    }
};

//updates info and ratings
const updateBook = async (req, res) => {
    try {
        const {
            id, title, author, genre, tags, status, rating,
            customRatings,
        } = req.body;

        if (!id || !status
            || typeof title !== 'string' || !title.trim()
            || typeof author !== 'string' || !author.trim()) {
            return res.status(400).json({
                error: 'Book ID, title, author, and status are required.',
            });
        }

        const validatedRatings = await normalizeCustomRatings(
            customRatings,
            req.session.account._id,
        );

        if (validatedRatings === null) {
            return res.status(400).json({
                error: 'Invalid custom ratings!',
            });
        }

        const updatedBook = await Book.findOneAndUpdate(
            { _id: id, owner: req.session.account._id },
            {
                title: title.trim(),
                author: author.trim(),
                genre: typeof genre === 'string' ? genre.trim() : '',
                tags: normalizeTags(tags),
                status,
                rating: rating === '' || rating == null ? null : Number(rating),
                ...(customRatings !== undefined
                    ? { customRatings: validatedRatings }
                    : {}),
            },
            { new: true, runValidators: true },
        );

        if (!updatedBook) {
            return res.status(404).json({
                error: 'Book not found.',
            });
        }

        return res.status(200).json({
            message: 'Book updated successfully!',
        });
    } catch {
        return res.status(400).json({
            error: 'Unable to update book.',
        });
    }
};

//calculates reading statistics for premium members
const getReadingStats = async (req, res) => {
    try {
        const account = await models.Account.findById(
            req.session.account._id,
        );

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        if (!account.premium) {
            return res.status(403).json({
                error: 'Premium membership is required!',
            });
        }

        const books = await Book.find({
            owner: req.session.account._id,
        }).lean().exec();

        const totalBooks = books.length;

        const finished = books.filter(
            (book) => book.status === 'Finished',
        ).length;

        const currentlyReading = books.filter(
            (book) => book.status === 'Currently Reading',
        ).length;

        const wantToRead = books.filter(
            (book) => book.status === 'Want to Read',
        ).length;

        const dnf = books.filter(
            (book) => book.status === 'DNF',
        ).length;

        const ratedBooks = books.filter(
            (book) => book.rating >= 1 && book.rating <= 5,
        );

        const averageRating = ratedBooks.length > 0
            ? ratedBooks.reduce(
                (sum, book) => sum + book.rating, 0,
            ) / ratedBooks.length
            : 0;

        const completionRate = totalBooks > 0
            ? Math.round((finished / totalBooks) * 100)
            : 0;

        return res.status(200).json({
            totalBooks,
            finished,
            currentlyReading,
            wantToRead,
            dnf,
            averageRating: Number(averageRating.toFixed(1)),
            completionRate,
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to retrieve reading statistics!',
        });
    }
};


module.exports = {
    libraryPage,
    addBook,
    getBooks,
    deleteBook,
    updateBook,
    getReadingStats,
};