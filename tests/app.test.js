const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../index");
const Task = require("../models/task");
const User = require("../models/user");

let agent;

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
});

afterAll(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
});

beforeEach(async () => {
    await Task.deleteMany({});
    await User.deleteMany({});
    agent = request.agent(app);
});

async function login() {
    const res = await agent
        .post("/login")
        .type("form")
        .send({
            username: "testuser",
            password: "123456"
        });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
}

describe("POST /login", () => {
    it("should create a new user and login", async () => {
        const res = await agent
            .post("/login")
            .type("form")
            .send({
                username: "yanis",
                password: "123456"
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.username).toBe("yanis");
    });

    it("should login existing user", async () => {
        await agent
            .post("/login")
            .type("form")
            .send({
                username: "yanis",
                password: "123456"
            });

        const secondAgent = request.agent(app);

        const res = await secondAgent
            .post("/login")
            .type("form")
            .send({
                username: "yanis",
                password: "123456"
            });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.username).toBe("yanis");
    });

    it("should reject wrong password", async () => {
        await agent
            .post("/login")
            .type("form")
            .send({
                username: "yanis",
                password: "123456"
            });

        const secondAgent = request.agent(app);

        const res = await secondAgent
            .post("/login")
            .type("form")
            .send({
                username: "yanis",
                password: "wrongpass"
            });

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it("should reject missing username or password", async () => {
        const res = await agent
            .post("/login")
            .type("form")
            .send({
                username: "",
                password: ""
            });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });
});

describe("Protected routes", () => {
    it("should block /add without session", async () => {
        const res = await request(app)
            .post("/add")
            .type("form")
            .send({ task: "Test Task" });

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it("should block /clear without session", async () => {
        const res = await request(app).post("/clear");

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it("should block /toggle without session", async () => {
        const task = await Task.create({ text: "Test Task" });

        const res = await request(app).post(`/toggle/${task._id}`);

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    it("should block /delete without session", async () => {
        const task = await Task.create({ text: "Test Task" });

        const res = await request(app).post(`/delete/${task._id}`);

        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });
});

describe("POST /add", () => {
    it("should create a new task", async () => {
        await login();

        const res = await agent
            .post("/add")
            .type("form")
            .send({ task: "Test Task" });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.task.text).toBe("Test Task");
    });

    it("should reject empty task", async () => {
        await login();

        const res = await agent
            .post("/add")
            .type("form")
            .send({ task: "" });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(false);
    });

    it("should reject long task", async () => {
        await login();

        const longText = "a".repeat(101);

        const res = await agent
            .post("/add")
            .type("form")
            .send({ task: longText });

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(false);
    });
});

describe("POST /toggle/:id", () => {
    it("should toggle task completed state", async () => {
        await login();

        const task = await Task.create({ text: "Toggle Test" });

        const res = await agent.post(`/toggle/${task._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.completed).toBe(true);
    });

    it("should fail with invalid id", async () => {
        await login();

        const res = await agent.post("/toggle/123");

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    it("should fail when task does not exist", async () => {
        await login();

        const fakeId = new mongoose.Types.ObjectId();

        const res = await agent.post(`/toggle/${fakeId}`);

        expect(res.statusCode).toBe(404);
        expect(res.body.success).toBe(false);
    });
});

describe("POST /delete/:id", () => {
    it("should delete a task", async () => {
        await login();

        const task = await Task.create({ text: "Delete Test" });

        const res = await agent.post(`/delete/${task._id}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const found = await Task.findById(task._id);
        expect(found).toBeNull();
    });

    it("should fail with invalid id", async () => {
        await login();

        const res = await agent.post("/delete/123");

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });
});

describe("POST /clear", () => {
    it("should delete all completed tasks", async () => {
        await login();

        await Task.create({ text: "Task 1", completed: true });
        await Task.create({ text: "Task 2", completed: false });

        const res = await agent.post("/clear");

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const remaining = await Task.find({});
        expect(remaining.length).toBe(1);
        expect(remaining[0].completed).toBe(false);
    });
});

describe("POST /logout", () => {
    it("should logout user", async () => {
        await login();

        const res = await agent.post("/logout");

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const protectedRes = await agent
            .post("/add")
            .type("form")
            .send({ task: "After logout" });

        expect(protectedRes.statusCode).toBe(401);
        expect(protectedRes.body.success).toBe(false);
    });
});

describe("GET /", () => {
    it("should render index page", async () => {
        const res = await request(app).get("/");

        expect(res.statusCode).toBe(200);
    });
});