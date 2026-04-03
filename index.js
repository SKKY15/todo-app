const express = require('express');
const app = express();
const mongoose = require("mongoose");
const task = require("./models/task");
const helmet = require("helmet");
const ejs = require('ejs')
require("dotenv").config();

app.use(helmet());

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("Connected to MongoDB"))
    .catch(err => console.log(err));

app.set('view engine', 'ejs');
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
const PORT = process.env.PORT || 3000;


app.get("/", async (req, res) => {
    try {
        const tasks = await task.find({});
        res.render("index", { tasks });
    } catch (e) {
        console.log(e)
        res.render("error", { message: "Failed to load tasks. Please try again later.", code: 500 });
    }
});

app.post("/add", async (req, res) => {
    try {
        let text = req.body.task?.trim();

        if (!text || text.length > 100) {
            return res.json({ success: false });
        }

        const newTask = await task.create({ text });

        res.json({ success: true, task: newTask });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false });
    }
});

app.post("/toggle/:id", async (req, res) => {
    try {
        const id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false });
        }

        const taskToToggle = await task.findById(id);

        if (!taskToToggle) {
            return res.status(404).json({ success: false });
        }

        taskToToggle.completed = !taskToToggle.completed;
        await taskToToggle.save();

        res.json({ success: true, completed: taskToToggle.completed });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false });
    }
});

app.post("/delete/:id", async (req, res) => {
    try {
        const id = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false });
        }

        await task.findByIdAndDelete(id);

        res.json({ success: true });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false });
    }
});

app.post("/clear", async (req, res) => {
    try {
        await task.deleteMany({ completed: true });
        res.json({ success: true });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false });
    }
});

app.use((req, res) => {
    res.render("error", { message: "Page Not Found.", code: 404 });
});

if (require.main === module) {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;