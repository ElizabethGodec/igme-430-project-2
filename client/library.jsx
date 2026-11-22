
const helper = require('./helper.js');
const React = require('react');
const { useState, useEffect } = React;
const { createRoot } = require('react-dom/client');


const handleBook = (e, onBookAdded) => {
    e.preventDefault();
    helper.hideError();

    const title = e.target.querySelector('#bookTitle').value;
    const author = e.target.querySelector('#bookAuthor').value;
    const genre = e.target.querySelector('#bookGenre').value;
    const status = e.target.querySelector('#bookStatus').value;
    const rating = e.target.querySelector('#bookRating').value;

    if (!title.trim() || !author.trim()) {
        helper.handleError('Title and author are required!');
        return false;
    }

    helper.sendPost(e.target.action, {
        title,
        author,
        genre,
        status,
        rating: rating === '' ? null : Number(rating),
    }, onBookAdded);
    return false;
};

const handleDeleteBook = async (id, onBookDeleted) => {
    const response = await fetch('/deleteBook', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
    });

    const result = await response.json();

    if (response.ok) {
        onBookDeleted();
    } else {
        helper.handleError(result.error || 'Could not delete book!');
    }
};

const handleUpdateBook = async (id, status, rating, triggerReload) => {
    try {
        const response = await fetch('/updateBook', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ id, status, rating }),
        });

        const result = await response.json();

        if (!response.ok) {
            helper.handleError(result.error || 'Unable to update book.');
            return false;
        }

        triggerReload();
        return true;
    } catch (err) {
        helper.handleError('Unable to connect to the server.');
        return false;
    }
};

const BookForm = (props) => {
    return (
        <form id="bookForm"
            onSubmit={(e) => handleBook(e, props.triggerReload)}
            name="bookForm"
            action="/addBook"
            method="POST"
            className="bookForm"
        >
            <label htmlFor="bookTitle">Title: </label>
            <input id="bookTitle" type="text" name="title" placeholder="Book Title" required />

            <label htmlFor="bookAuthor">Author: </label>
            <input id="bookAuthor" type="text" name="author" placeholder="Author" required />

            <label htmlFor="bookGenre">Genre: </label>
            <input id="bookGenre" type="text" name="genre" placeholder="e.g. Fantasy, Romance, Horror" />

            <label htmlFor="bookStatus">Reading Status: </label>
            <select id="bookStatus" name="status" defaultValue="Want to Read">
                <option value="Want to Read">Want to Read</option>
                <option value="Currently Reading">Currently Reading</option>
                <option value="Finished">Finished</option>
                <option value="DNF">DNF</option>
            </select>

            <label htmlFor="bookRating">Rating: </label>
            <select id="bookRating" name="rating" defaultValue="">
                <option value="">Not Rated</option>
                <option value="1">1 Star</option>
                <option value="2">2 Stars</option>
                <option value="3">3 Stars</option>
                <option value="4">4 Stars</option>
                <option value="5">5 Stars</option>
            </select>
            <input className="addBookSubmit" type="submit" value="Add Book" />
        </form>
    );
};

const BookList = (props) => {
    const [books, setBooks] = useState(props.books);
    const [editingBookId, setEditingBookId] = useState(null);

    useEffect(() => {
        const loadBooksFromServer = async () => {
            const response = await fetch('/getBooks');
            const data = await response.json();
            setBooks(data.books);
        };

        loadBooksFromServer();
    }, [props.reloadBooks]);

    if (books.length === 0) {
        return (
            <div className="bookList">
                <h3 className="emptyBook">No Books Yet!</h3>
            </div>
        );
    }

    const bookNodes = books.map(book => (
        <div key={book._id} className="book">
            <h3 className="bookTitle">{book.title}</h3>
            <p className="bookAuthor">By {book.author}</p>
            <p className="bookGenre">Genre: {book.genre || 'Not specified'}</p>
            {editingBookId === book._id ? (
                <>
                    <label htmlFor={`status-${book._id}`}>Reading Status:</label>
                    <select
                        id={`status-${book._id}`}
                        className="bookStatus"
                        defaultValue={book.status}
                    >
                        <option value="Want to Read">Want to Read</option>
                        <option value="Currently Reading">Currently Reading</option>
                        <option value="Finished">Finished</option>
                        <option value="DNF">DNF</option>
                    </select>

                    <label htmlFor={`rating-${book._id}`}>Overall Rating:</label>
                    <select
                        id={`rating-${book._id}`}
                        className="bookRating"
                        defaultValue={book.rating ?? ''}
                    >
                        <option value="">Not Rated</option>
                        <option value="1">1/5</option>
                        <option value="2">2/5</option>
                        <option value="3">3/5</option>
                        <option value="4">4/5</option>
                        <option value="5">5/5</option>
                    </select>
                    <div className="editActions">
                        <button
                            type="button"
                            className="saveBook"
                            onClick={async () => {
                                const status = document.getElementById(`status-${book._id}`).value;
                                const rating = document.getElementById(`rating-${book._id}`).value;

                                const success = await handleUpdateBook(
                                    book._id,
                                    status,
                                    rating,
                                    props.triggerReload
                                );

                                if (success) {
                                    setEditingBookId(null);
                                }
                            }}
                        >
                            Save Changes
                        </button>

                        <button
                            type="button"
                            className="cancelEdit"
                            onClick={() => setEditingBookId(null)}
                        >
                            Cancel
                        </button>
                    </div>
                </>
            ) : (
                <>
                    <p className="bookStatus">Status: {book.status}</p>
                    <p className="bookRating">
                        Rating: {book.rating ? `${book.rating}/5` : 'Not Rated'}
                    </p>
                </>
            )}

            {editingBookId !== book._id && (
                <button
                    className="editBook"
                    type="button"
                    onClick={() => setEditingBookId(book._id)}
                >
                    Edit
                </button>
            )}

            <button
                type="button"
                className="deleteBook"
                onClick={() => handleDeleteBook(book._id, props.triggerReload)}
            >
                Delete
            </button>
        </div>
    ));

    return (
        <div className="bookList">
            {bookNodes}
        </div>
    );
};

const App = () => {
    const [reloadBooks, setReloadBooks] = useState(false);

    return (
        <div>
            <header className="libraryHeader">
                <h1>My Book Nook</h1>
                <p>Your cozy corner for tracking every reading adventure.</p>
            </header>
            <div id="addBook">
                <BookForm
                    triggerReload={() => setReloadBooks(prev => !prev)}
                />
            </div>

            <div id="books">
                <h2 className="sectionHeading">My Books</h2>
                <BookList
                    books={[]}
                    reloadBooks={reloadBooks}
                    triggerReload={() => setReloadBooks(prev => !prev)}
                />
            </div>
        </div>
    );
};

const init = () => {
    const root = createRoot(document.getElementById('app'));
    root.render(<App />);
};

window.onload = init;
