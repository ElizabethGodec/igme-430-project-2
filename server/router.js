const controllers = require('./controllers');
const mid = require('./middleware');

//defines app endpoints and their required middleware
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

    app.post('/changePassword', mid.requiresSecure, mid.requiresLogin, controllers.Account.changePassword);

    app.get('/getMembership', mid.requiresLogin, controllers.Account.getMembership);

    app.post('/updateMembership', mid.requiresSecure, mid.requiresLogin, controllers.Account.updateMembership);

    app.get('/getReadingStats', mid.requiresLogin, controllers.Book.getReadingStats);

    app.get('/getRatingCategories', mid.requiresLogin, controllers.Account.getRatingCategories);

    app.post('/addRatingCategory', mid.requiresSecure, mid.requiresLogin, controllers.Account.addRatingCategory);

    app.post('/deleteRatingCategory', mid.requiresSecure, mid.requiresLogin, controllers.Account.deleteRatingCategory);

    app.use((req, res) => {
        return res.status(404).render('404');
    });

};

module.exports = router;