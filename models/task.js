const { Schema, model } = require("mongoose")

const task = new Schema({
    text : String,
    completed : {
        type : Boolean,
        default : false
    },
    
})

const Task = model("Task", task)

module.exports = Task;