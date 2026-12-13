const models = require('../models');
const Book = models.Book;

const libraryPage = async (req, res) => {
    return res.render('app');
};

const addBook = async (req, res) => {
    if (!req.body.title || !req.body.author) {
        return res.status(400).json({ error: 'Title and author are required!' });
    }

    const bookData = {
        title: req.body.title,
        author: req.body.author,
        genre: req.body.genre,
        status: req.body.status,
        rating: req.body.rating,
        owner: req.session.account._id,
    };

    try {
        const newBook = new Book(bookData);
        await newBook.save();
        return res.status(201).json({
            title: newBook.title,
            author: newBook.author,
            genre: newBook.genre,
            status: newBook.status,
            rating: newBook.rating,
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ error: 'Book already exists!' });
        }
        return res.status(500).json({ error: 'An error occurred adding the book!' });
    }
};

const getBooks = async (req, res) => {
    try {
        const query = { owner: req.session.account._id };
        //filter books
        const validStatuses = [
            'Want to Read',
            'Currently Reading',
            'Finished',
            'DNF',
        ];

        if (req.query.status && req.query.status !== 'All') {
            if (!validStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    error: 'Invalid reading status!',
                });
            }

            query.status = req.query.status;
        }
        const docs = await Book.find(query).select('title author genre status rating').lean().exec();
        return res.json({ books: docs });
    } catch {
        return res.status(500).json({ error: 'Error retrieving books!' });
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

const updateBook = async (req, res) => {
    try {
        const { id, status, rating } = req.body;

        if (!id || !status) {
            return res.status(400).json({
                error: 'Book ID and reading status are required.',
            });
        }

        const updatedBook = await models.Book.findOneAndUpdate(
            { _id: id, owner: req.session.account._id },
            {
                status,
                rating: rating === '' || rating == null ? null : Number(rating),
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

// Calculates reading statistics for premium members.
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