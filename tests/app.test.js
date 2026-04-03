const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../index");
const Task = require("../models/task");

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
});

afterAll(async () => {
    await mongoose.connection.close();
});

beforeEach(async () => {
    await Task.deleteMany({});
});


describe("POST /add", () => {
    it("should create a new task", async () => {
        const res = await request(app)
            .post("/add")
            .send("task=Test Task");

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.task.text).toBe("Test Task");
    });

    it("should reject empty task", async () => {
        const res = await request(app)
            .post("/add")
            .send("task=");

        expect(res.body.success).toBe(false);
    });

    it("should reject long task", async () => {
        const longText = "a".repeat(101);

        const res = await request(app)
            .post("/add")
            .send(`task=${longText}`);

        expect(res.body.success).toBe(false);
    });
});


describe("POST /toggle/:id", () => {
    it("should toggle task completed state", async () => {
        const task = await Task.create({ text: "Toggle Test" });

        const res = await request(app)
            .post(`/toggle/${task._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.completed).toBe(true);
    });

    it("should fail with invalid id", async () => {
        const res = await request(app)
            .post("/toggle/123");

        expect(res.statusCode).toBe(400);
    });
});


describe("POST /delete/:id", () => {
    it("should delete a task", async () => {
        const task = await Task.create({ text: "Delete Test" });

        const res = await request(app)
            .post(`/delete/${task._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const found = await Task.findById(task._id);
        expect(found).toBeNull();
    });

    it("should fail with invalid id", async () => {
        const res = await request(app)
            .post("/delete/123");

        expect(res.statusCode).toBe(400);
    });
});


describe("POST /clear", () => {
    it("should delete all completed tasks", async () => {
        await Task.create({ text: "Task 1", completed: true });
        await Task.create({ text: "Task 2", completed: false });

        const res = await request(app).post("/clear");

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const remaining = await Task.find({});
        expect(remaining.length).toBe(1);
        expect(remaining[0].completed).toBe(false);
    });
});