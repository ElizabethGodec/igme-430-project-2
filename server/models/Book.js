const mongoose = require('mongoose');
const _ = require('underscore');

const setTitle = (title) => _.escape(title).trim();

const BookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        set: setTitle,
    },
    author: {
        type: String,
        required: true,
        trim: true,
    },
    genre: {
        type: String,
        trim: true,
        default: '',
    },
    status: {
        type: String,
        required: true,
        enum: ['Want to Read', 'Currently Reading', 'Finished', 'DNF'],
        default: 'Want to Read',
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
    },
    owner: {
        type: mongoose.Schema.ObjectId,
        required: true,
        ref: 'Account',
    },
    createdDate: {
        type: Date,
        default: Date.now,
    },
});

BookSchema.statics.toAPI = (doc) => ({
    title: doc.title,
    author: doc.author,
});

const BookModel = mongoose.model('Book', BookSchema);
module.exports = BookModel;