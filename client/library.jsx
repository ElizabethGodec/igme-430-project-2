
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

//filter by reading status
const BookFilter = ({ selectedStatus, onStatusChange }) => {
    return (
        <div className="bookFilter">
            <label htmlFor="filterStatus">
                Filter by Reading Status:
            </label>

            <select
                id="filterStatus"
                value={selectedStatus}
                onChange={(e) => onStatusChange(e.target.value)}
            >
                <option value="All">All Books</option>
                <option value="Want to Read">Want to Read</option>
                <option value="Currently Reading">Currently Reading</option>
                <option value="Finished">Finished</option>
                <option value="DNF">DNF</option>
            </select>
        </div>
    );
};

const BookList = (props) => {
    const [books, setBooks] = useState(props.books);
    const [editingBookId, setEditingBookId] = useState(null);

    useEffect(() => {
        const loadBooksFromServer = async () => {
            try {
                const response = await fetch(
                    `/getBooks?status=${encodeURIComponent(props.selectedStatus)}`
                );

                const data = await response.json();

                if (!response.ok) {
                    helper.handleError(data.error || 'Unable to retrieve books.');
                    return;
                }

                setBooks(data.books);
            } catch {
                helper.handleError('Unable to connect to the server.');
            }
        };

        loadBooksFromServer();
    }, [props.reloadBooks, props.selectedStatus]);

    if (books.length === 0) {
        return (
            <div className="bookList">
                <h3 className="emptyBook">
                    {props.selectedStatus === 'All'
                        ? 'No Books Yet!'
                        : 'No books match this reading status.'}
                </h3>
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

// allows users to change their account password
const PasswordChange = () => {
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    const handlePasswordChange = async (e) => {
        e.preventDefault();

        const form = e.currentTarget;
        const currentPass = form.currentPass.value;
        const newPass = form.newPass.value;
        const newPass2 = form.newPass2.value;

        setMessage('');

        if (newPass !== newPass2) {
            setIsError(true);
            setMessage('New passwords do not match!');
            return;
        }

        try {
            const response = await fetch('/changePassword', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    currentPass,
                    newPass,
                    newPass2,
                }),
            });

            const result = await response.json();

            setIsError(!response.ok);
            setMessage(response.ok ? result.message : result.error);

            if (response.ok) {
                form.reset();
            }
        } catch {
            setIsError(true);
            setMessage('Unable to connect to the server.');
        }
    };

    return (
        <div className="accountSettings">
            <h2 className="sectionHeading">Account Settings</h2>

            <form className="bookForm" onSubmit={handlePasswordChange}>
                <h3>Change Password</h3>

                <label htmlFor="currentPass">Current Password:</label>
                <input
                    id="currentPass"
                    name="currentPass"
                    type="password"
                    autoComplete="current-password"
                    required
                />

                <label htmlFor="newPass">New Password:</label>
                <input
                    id="newPass"
                    name="newPass"
                    type="password"
                    autoComplete="new-password"
                    required
                />

                <label htmlFor="newPass2">Confirm New Password:</label>
                <input
                    id="newPass2"
                    name="newPass2"
                    type="password"
                    autoComplete="new-password"
                    required
                />

                <input
                    className="addBookSubmit"
                    type="submit"
                    value="Change Password"
                />

                {message && (
                    <p
                        role="status"
                        style={{ color: isError ? '#A94442' : '#386641' }}
                    >
                        {message}
                    </p>
                )}
            </form>
        </div>
    );
};

//simulated premium membership
const Membership = ({ premium, setPremium }) => {
    const [message, setMessage] = useState('');

    const handleMembership = async () => {
        try {
            const response = await fetch('/updateMembership', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ premium: !premium }),
            });

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.error);
                return;
            }

            setPremium(data.premium);
            setMessage(data.message);
        } catch {
            setMessage('Unable to update membership.');
        }
    };

    return (
        <div className="membership">
            <h2>Title to Rate Premium</h2>

            <p className="membershipStatus">
                Current Membership: {premium ? 'Premium' : 'Free'}
            </p>

            <p>
                Unlock personalized reading statistics and discover
                more about your reading habits!
            </p>

            <h3>$2.99 / month</h3>

            <button
                type="button"
                className="membershipButton"
                onClick={handleMembership}
            >
                {premium ? 'Deactivate Premium' : 'Activate Premium'}
            </button>

            <p className="membershipDisclaimer">
                Demonstration only. No actual payments are collected.
            </p>

            {message && <p role="status">{message}</p>}
        </div>
    );
};

//retrieves and displays personalized premium reading statistics
const ReadingStats = ({ premium, reloadBooks }) => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!premium) {
            setStats(null);
            return;
        }

        const loadStats = async () => {
            try {
                setError('');

                const response = await fetch('/getReadingStats');
                const data = await response.json();

                if (!response.ok) {
                    setError(data.error);
                    return;
                }

                setStats(data);
            } catch {
                setError('Unable to retrieve reading statistics.');
            }
        };

        loadStats();
    }, [premium, reloadBooks]);

    if (!premium) {
        return (
            <div className="lockedStats">
                <h2>My Reading Journey</h2>
                <p>Unlock Premium to view your reading statistics!</p>
            </div>
        );
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!stats) {
        return <p>Loading reading statistics...</p>;
    }

    return (
        <div className="readingStats">
            <h2>My Reading Journey</h2>
            <p>Your personalized reading statistics</p>

            <div className="statsGrid">
                <div className="statCard">
                    <h3>{stats.totalBooks}</h3>
                    <p>Total Books</p>
                </div>

                <div className="statCard">
                    <h3>{stats.finished}</h3>
                    <p>Books Finished</p>
                </div>

                <div className="statCard">
                    <h3>
                        {stats.averageRating
                            ? `${stats.averageRating}/5`
                            : 'N/A'}
                    </h3>
                    <p>Average Rating</p>
                </div>

                <div className="statCard">
                    <h3>{stats.completionRate}%</h3>
                    <p>Completion Rate</p>
                </div>
            </div>

            <div className="statusBreakdown">
                <h3>Reading Status Breakdown</h3>
                <p>Want to Read: {stats.wantToRead}</p>
                <p>Currently Reading: {stats.currentlyReading}</p>
                <p>Finished: {stats.finished}</p>
                <p>DNF: {stats.dnf}</p>
            </div>
        </div>
    );
};

const App = () => {
    const [reloadBooks, setReloadBooks] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [premium, setPremium] = useState(false);

    //retrieves the user's saved membership when the page loads
    useEffect(() => {
        const loadMembership = async () => {
            try {
                const response = await fetch('/getMembership');
                const data = await response.json();

                if (response.ok) {
                    setPremium(data.premium);
                } else {
                    helper.handleError(data.error);
                }
            } catch {
                helper.handleError('Unable to retrieve membership.');
            }
        };

        loadMembership();
    }, []);

    return (
        <div>
            <header className="libraryHeader">
                <h1>My Book Nook</h1>
                <p>Your cozy corner for tracking every reading adventure.</p>
            </header>
            <ReadingStats
                premium={premium}
                reloadBooks={reloadBooks}
            />
            <div id="addBook">
                <BookForm
                    triggerReload={() => setReloadBooks(prev => !prev)}
                />
            </div>

            <div id="books">
                <h2 className="sectionHeading">My Books</h2>

                <BookFilter
                    selectedStatus={selectedStatus}
                    onStatusChange={setSelectedStatus}
                />

                <BookList
                    books={[]}
                    reloadBooks={reloadBooks}
                    selectedStatus={selectedStatus}
                    triggerReload={() => setReloadBooks(prev => !prev)}
                />
            </div>

            <Membership
                premium={premium}
                setPremium={setPremium}
            />

            <PasswordChange />

        </div>
    );
};

const init = () => {
    const root = createRoot(document.getElementById('app'));
    root.render(<App />);
};

window.onload = init;
