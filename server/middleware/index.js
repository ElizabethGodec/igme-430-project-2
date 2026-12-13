//restricts access to authentiucated users
const requiresLogin = (req, res, next) => {
    if (!req.session.account) {
        return res.redirect('/');
    }
    return next();
};

//rediurects authenticated usrees to their libraruy
const requiresLogout = (req, res, next) => {
    if (req.session.account) {
        return res.redirect('/library');
    }

    return next();
};

//redirects insecure production requests to HTTPS
const requiresSecure = (req, res, next) => {
    if(req.headers['x-forwarded-proto'] !== 'https') {
        return res.redirect(`https://${req.hostname}${req.url}`);
    }
    return next();
};

//allows local development without https
const bypassSecure = (req, res, next) => {
    next();
};

module.exports.requiresLogin = requiresLogin;
module.exports.requiresLogout = requiresLogout;

if(process.env.NODE_ENV === 'production') {
    module.exports.requiresSecure = requiresSecure;
} else {
    module.exports.requiresSecure = bypassSecure;
}