const models = require('../models');
const Account = models.Account;

const loginPage = (req, res) => {
    return res.render('login');
};

const logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
};

const login = (req, res) => {
    const username = `${req.body.username}`;
    const pass = `${req.body.pass}`;

    if (!username || !pass) {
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

const signup = async (req, res) => {
    const username = `${req.body.username}`;
    const pass = `${req.body.pass}`;
    const pass2 = `${req.body.pass2}`;

    if (!username || !pass || !pass2) {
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

const changePassword = (req, res) => {
    const { currentPass, newPass, newPass2 } = req.body;

    if (!currentPass || !newPass || !newPass2) {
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

// Retrieves the current user's membership status.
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

// Updates the user's simulated premium membership.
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

module.exports = {
    loginPage,
    login,
    logout,
    signup,
    changePassword,
    getMembership,
    updateMembership,
};