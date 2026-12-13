const models = require('../models');
const Account = models.Account;

//renders the login page
const loginPage = (req, res) => {
    return res.render('login');
};

//ends the users session and redirects to the login page
const logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
};

//authenticates the user and creates an account session
const login = (req, res) => {
    const { username, pass } = req.body;

    if (typeof username !== 'string' || !username.trim()
        || typeof pass !== 'string' || !pass) {
        return res.status(400).json({ error: 'All fields are required!' });
    }

    return Account.authenticate(username, pass, (err, account) => {
        if (err || !account) {
            return res.status(401).json({ error: 'Wrong username or password!' });
        }

        req.session.account = Account.toAPI(account);

        return res.json({ redirect: '/library' });
    });
};

//creates a bew account with a hashed password
const signup = async (req, res) => {
    const { username, pass, pass2 } = req.body;

    if (typeof username !== 'string' || !username.trim()
        || typeof pass !== 'string' || !pass
        || typeof pass2 !== 'string' || !pass2) {
        return res.status(400).json({ error: 'All fields are required!' });
    }

    if (pass !== pass2) {
        return res.status(400).json({ error: 'Passwords do not match!' });
    }

    try {
        const hash = await Account.generateHash(pass);
        const newAccount = new Account({ username, password: hash });
        await newAccount.save();
        req.session.account = Account.toAPI(newAccount);
        return res.json({ redirect: '/library' });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ error: 'Username already in use!' });
        }
        return res.status(500).json({ error: 'An error occurred!' });
    }
};

//verifies the current passwrod before saving a new hashed password
const changePassword = (req, res) => {
    const { currentPass, newPass, newPass2 } = req.body;

    if (typeof currentPass !== 'string' || !currentPass
        || typeof newPass !== 'string' || !newPass
        || typeof newPass2 !== 'string' || !newPass2) {
        return res.status(400).json({
            error: 'All fields are required!',
        });
    }

    if (newPass !== newPass2) {
        return res.status(400).json({
            error: 'New passwords do not match!',
        });
    }

    return Account.authenticate(
        req.session.account.username,
        currentPass,
        async (err, account) => {
            if (err) {
                return res.status(500).json({
                    error: 'An error occurred!',
                });
            }

            if (!account) {
                return res.status(401).json({
                    error: 'Current password is incorrect!',
                });
            }

            try {
                account.password = await Account.generateHash(newPass);
                await account.save();

                return res.status(200).json({
                    message: 'Password changed successfully!',
                });
            } catch {
                return res.status(500).json({
                    error: 'Unable to change password!',
                });
            }
        },
    );
};

// Retrieves the current user's membership status
const getMembership = async (req, res) => {
    try {
        const account = await Account.findById(req.session.account._id);

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        return res.status(200).json({
            premium: account.premium === true,
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to retrieve membership!',
        });
    }
};

// Updates the user's simulated premium membership
const updateMembership = async (req, res) => {
    const { premium } = req.body;

    if (typeof premium !== 'boolean') {
        return res.status(400).json({
            error: 'Invalid membership status!',
        });
    }

    try {
        const account = await Account.findByIdAndUpdate(
            req.session.account._id,
            { premium },
            { new: true },
        );

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        return res.status(200).json({
            premium: account.premium,
            message: premium
                ? 'Premium membership activated!'
                : 'Premium membership deactivated!',
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to update membership!',
        });
    }
};

// reusable custom rating categories
const getRatingCategories = async (req, res) => {
    try {
        const account = await Account.findById(
            req.session.account._id,
        );

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        return res.status(200).json({
            categories: account.ratingCategories || [],
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to retrieve rating categories!',
        });
    }
};

// Creates a reusable rating category
const addRatingCategory = async (req, res) => {
    const { name } = req.body;

    if (typeof name !== 'string'
        || !name.trim()
        || name.trim().length > 50) {
        return res.status(400).json({
            error: 'Enter a category name between 1 and 50 characters!',
        });
    }

    try {
        const account = await Account.findById(
            req.session.account._id,
        );

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        const duplicate = account.ratingCategories.some(
            (category) => category.name.toLowerCase()
                === name.trim().toLowerCase(),
        );

        if (duplicate) {
            return res.status(400).json({
                error: 'This rating category already exists!',
            });
        }

        account.ratingCategories.push({
            name: name.trim(),
        });

        await account.save();

        return res.status(201).json({
            categories: account.ratingCategories,
            message: 'Rating category added!',
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to add rating category!',
        });
    }
};

// deletes a category and its ratings
const deleteRatingCategory = async (req, res) => {
    const { id } = req.body;

    if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) {
        return res.status(400).json({
            error: 'Valid category ID is required!',
        });
    }

    try {
        const account = await Account.findById(
            req.session.account._id,
        );

        if (!account) {
            return res.status(404).json({
                error: 'Account not found!',
            });
        }

        const category = account.ratingCategories.id(id);

        if (!category) {
            return res.status(404).json({
                error: 'Rating category not found!',
            });
        }

        account.ratingCategories.pull(id);
        await account.save();

        await models.Book.updateMany(
            { owner: req.session.account._id },
            {
                $pull: {
                    customRatings: { categoryId: id },
                },
            },
        );

        return res.status(200).json({
            categories: account.ratingCategories,
            message: 'Rating category deleted!',
        });
    } catch {
        return res.status(500).json({
            error: 'Unable to delete rating category!',
        });
    }
};

module.exports = {
    loginPage,
    login,
    logout,
    signup,
    changePassword,
    getMembership,
    updateMembership,
    getRatingCategories,
    addRatingCategory,
    deleteRatingCategory,
};