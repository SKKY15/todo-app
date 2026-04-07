const { Schema, model } = require("mongoose")

const user = new Schema({
    username: String,
    password: String,
    createdAt: {
        type : Date,
        default : Date.now
    },
})



module.exports = model("users-schemas", user)