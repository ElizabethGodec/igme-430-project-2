const mongoose = require('mongoose');


const BookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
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
    tags: {
        type: [String],
        default: [],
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
    customRatings: [{
        _id: false,
        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
    }],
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

//conversts a book doc into a simplified APi object
BookSchema.statics.toAPI = (doc) => ({
    title: doc.title,
    author: doc.author,
});

const BookModel = mongoose.model('Book', BookSchema);
module.exports = BookModel;