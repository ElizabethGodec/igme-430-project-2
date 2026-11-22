const controllers = require('./controllers');
const mid = require('./middleware');

const router = (app) => {
    app.get('/getBooks', mid.requiresLogin, controllers.Book.getBooks);

    app.get('/login', mid.requiresSecure, mid.requiresLogout, controllers.Account.loginPage);
    app.post('/login', mid.requiresSecure, mid.requiresLogout, controllers.Account.login);

    app.post('/signup', mid.requiresSecure, mid.requiresLogout, controllers.Account.signup);

    app.get('/logout', mid.requiresLogin, controllers.Account.logout);

    app.get('/library', mid.requiresLogin, controllers.Book.libraryPage);
    app.post('/addBook', mid.requiresLogin, controllers.Book.addBook);

    app.get('/', mid.requiresSecure, mid.requiresLogout, controllers.Account.loginPage);

    app.post('/deleteBook', mid.requiresLogin, controllers.Book.deleteBook);
    
    app.post('/updateBook', mid.requiresLogin, controllers.Book.updateBook);
};

module.exports = router;