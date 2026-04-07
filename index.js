const express = require('express');
const app = express();
const mongoose = require("mongoose");
const task = require("./models/task");
const users = require('./models/user');
const helmet = require("helmet");
const bcrypt = require('bcrypt');
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
require("dotenv").config();

const saltRounds = 10;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
    cookie: {
        maxAge: 1000 * 3600 * 24 * 7
    }
}));

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
        styleSrc: [
          "'self'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "'unsafe-inline'"
        ],
        fontSrc: [
          "'self'",
          "https://cdnjs.cloudflare.com",
          "data:"
        ],
        imgSrc: ["'self'", "data:"]
      }
    }
  })
);

app.use(requireLogin);

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("Connected to MongoDB"))
    .catch(err => console.log(err));

app.set('view engine', 'ejs');
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;

app.get("/", async (req, res) => {
    try {
        const tasks = await task.find({username : req.session.user?.username || null}).sort({ createdAt: -1 });
        res.render("index", { 
            tasks,
            user: req.session.user || null
        });
    } catch {
        res.render("error", { message: "Failed to load tasks.", code: 500 });
    }
});

app.post("/add", async (req, res) => {
    try {
        let text = req.body.task?.trim();

        if (!text || text.length > 100) {
            return res.json({ success: false });
        }

        const newTask = await task.create({ username: req.session.user.username, text });

        res.json({ success: true, task: newTask });
    } catch {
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
    } catch {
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
    } catch {
        res.status(500).json({ success: false });
    }
});

app.post("/clear", async (req, res) => {
    try {
        await task.deleteMany({ completed: true });
        res.json({ success: true });
    } catch {
        res.status(500).json({ success: false });
    }
});

app.post("/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false });
    }

    try {
        let existingUser = await users.findOne({ username });

        if (!existingUser) {
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            const newUser = await users.create({
                username,
                password: hashedPassword
            });

            req.session.user = { username };

            return res.json({
                success: true,
                user: {
                    id: newUser._id,
                    username: newUser.username
                }
            });
        }

        const match = await bcrypt.compare(password, existingUser.password);

        if (!match) {
            return res.status(401).json({ success: false });
        }

        req.session.user = { username };

        return res.json({
            success: true,
            user: {
                id: existingUser._id,
                username: existingUser.username
            }
        });
    } catch {
        return res.status(500).json({ success: false });
    }
});

app.post("/logout", (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ success: false });
        }

        res.clearCookie("connect.sid");
        return res.json({ success: true });
    });
});

app.use((req, res) => {
    res.render("error", { message: "Page Not Found.", code: 404 });
});

function requireLogin(req, res, next) {
    if (req.path === "/login") return next();

    if (req.method === "POST" && !req.session.user) {
        return res.status(401).json({ success: false });
    }

    next();
}

if (require.main === module) {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;