const { Schema, model } = require("mongoose")

const task = new Schema({
    username : String,
    text : String,
    completed : {
        type : Boolean,
        default : false
    },

    
})

const Task = model("Task", task)

module.exports = Task;