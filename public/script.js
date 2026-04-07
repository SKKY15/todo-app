let currentFilter = "all";

function getTasks() {
    return document.querySelectorAll(".tasks");
}

function updateCounts() {
    const tasks = getTasks();

    const all = tasks.length;
    const active = [...tasks].filter(t => t.dataset.completed === "false").length;
    const completed = [...tasks].filter(t => t.dataset.completed === "true").length;

    const buttons = document.querySelectorAll(".task_filter button");

    buttons[0].innerText = `All (${all})`;
    buttons[1].innerText = `Active (${active})`;
    buttons[2].innerText = `Completed (${completed})`;
}

function updateClearButton() {
    const tasks = getTasks();
    const completed = [...tasks].filter(t => t.dataset.completed === "true").length;
    const clearBtn = document.querySelector(".clear-btn");

    if (!clearBtn) return;

    if (completed === 0) {
        clearBtn.style.display = "none";
    } else {
        clearBtn.style.display = "block";
        clearBtn.innerText = `Clear Completed Tasks (${completed})`;
    }
}

function updateEmptyState() {
    const container = document.querySelector(".th_container");
    const tasks = getTasks();
    const visibleTasks = [...tasks].filter(t => t.style.display !== "none");
    let emptyMsg = container.querySelector(".empty-msg");

    if (visibleTasks.length === 0) {
        if (!emptyMsg) {
            const p = document.createElement("p");
            p.className = "empty-msg";
            p.style = "margin-top:20px;color:grey;font-style:italic;";

            if (currentFilter === "completed") {
                p.innerText = "No tasks completed yet";
            } else if (currentFilter === "active") {
                p.innerText = "No active tasks";
            } else {
                p.innerText = "No tasks yet, add a task to get started!";
            }

            container.appendChild(p);
        } else {
            if (currentFilter === "completed") {
                emptyMsg.innerText = "No tasks completed yet";
            } else if (currentFilter === "active") {
                emptyMsg.innerText = "No active tasks";
            } else {
                emptyMsg.innerText = "No tasks yet, add a task to get started!";
            }
        }
    } else {
        if (emptyMsg) emptyMsg.remove();
    }
}

function closeModal() {
    modal.style.display = "none";
    overlay.style.display = "none";
}

function openModal() {
    modal.style.display = "block";
    overlay.style.display = "block";
}

const filterButtons = document.querySelectorAll(".task_filter button");

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        currentFilter = button.dataset.filter;

        getTasks().forEach(task => {
            const completed = task.dataset.completed === "true";

            if (currentFilter === "all") {
                task.style.display = "flex";
            } else if (currentFilter === "active") {
                task.style.display = completed ? "none" : "flex";
            } else {
                task.style.display = completed ? "flex" : "none";
            }
        });

        updateEmptyState();
    });
});

document.addEventListener("click", async e => {
    const deleteBtn = e.target.closest(".delete");
    if (deleteBtn) {
        const taskDiv = deleteBtn.closest(".tasks");
        const id = deleteBtn.dataset.id;

        try {
            const res = await fetch(`/delete/${id}`, { method: "POST" });
            const data = await res.json();

            if (data.success) {
                taskDiv.remove();
                updateCounts();
                updateClearButton();
                updateEmptyState();

                iziToast.success({
                    title: "Success",
                    message: "Task deleted",
                    position: "topRight",
                    timeout: 1200
                });
            } else {
                iziToast.error({
                    title: "Error",
                    message: "Failed to delete task",
                    position: "topRight",
                    timeout: 1200
                });
            }
        } catch {
            iziToast.error({
                title: "Error",
                message: "Server error",
                position: "topRight",
                timeout: 1200
            });
        }

        return;
    }

    const clearBtn = e.target.closest(".clear-btn");
    if (clearBtn) {
        try {
            const res = await fetch("/clear", { method: "POST" });
            const data = await res.json();

            if (data.success) {
                getTasks().forEach(task => {
                    if (task.dataset.completed === "true") {
                        task.remove();
                    }
                });

                updateCounts();
                updateClearButton();
                updateEmptyState();

                iziToast.success({
                    title: "Success",
                    message: "Completed tasks cleared",
                    position: "topRight",
                    timeout: 1200
                });
            } else {
                iziToast.error({
                    title: "Error",
                    message: "Failed to clear tasks",
                    position: "topRight",
                    timeout: 1200
                });
            }
        } catch {
            iziToast.error({
                title: "Error",
                message: "Server error",
                position: "topRight",
                timeout: 1200
            });
        }

        return;
    }
});

document.addEventListener("change", async e => {
    const checkbox = e.target.closest(".toggle");
    if (!checkbox) return;

    const id = checkbox.dataset.id;

    try {
        const res = await fetch(`/toggle/${id}`, { method: "POST" });
        const data = await res.json();

        if (data.success) {
            const taskDiv = checkbox.closest(".tasks");
            const span = checkbox.nextElementSibling;

            if (data.completed) {
                span.style.textDecoration = "line-through";
                span.style.color = "gray";
                taskDiv.dataset.completed = "true";
            } else {
                span.style.textDecoration = "none";
                span.style.color = "black";
                taskDiv.dataset.completed = "false";
            }

            if (currentFilter === "active" && data.completed) {
                taskDiv.style.display = "none";
            } else if (currentFilter === "completed" && !data.completed) {
                taskDiv.style.display = "none";
            } else {
                taskDiv.style.display = "flex";
            }

            updateCounts();
            updateClearButton();
            updateEmptyState();
        } else {
            iziToast.error({
                title: "Error",
                message: "Failed to update task",
                position: "topRight",
                timeout: 1200
            });
        }
    } catch {
        iziToast.error({
            title: "Error",
            message: "Server error",
            position: "topRight",
            timeout: 1200
        });
    }
});

const form = document.getElementById("taskForm");
const input = document.getElementById("task");
const container = document.querySelector(".th_container");

form.addEventListener("submit", async e => {
    e.preventDefault();

    const text = input.value.trim();
    if (!text) return;

    try {
        const res = await fetch("/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: `task=${encodeURIComponent(text)}`
        });

        const data = await res.json();

        if (data.success) {
            const task = data.task;
            const emptyMsg = container.querySelector(".empty-msg");
            if (emptyMsg) emptyMsg.remove();

            const div = document.createElement("div");
            div.className = "tasks";
            div.setAttribute("data-completed", "false");
            div.style = "display:flex;align-items:center;gap:10px;width:100%;padding:10px;";

            div.innerHTML = `
                <input type="checkbox" class="toggle" data-id="${task._id}">
                <span>${task.text}</span>
                <button class="delete" data-id="${task._id}" style="margin-left:auto;background-color:transparent;border:none;color:grey;cursor:pointer;">
                    <i class="fas fa-trash"></i>
                </button>
            `;

            if (currentFilter === "completed") {
                div.style.display = "none";
            }

            container.appendChild(div);
            input.value = "";

            updateCounts();
            updateClearButton();
            updateEmptyState();

            iziToast.success({
                title: "Success",
                message: "Task added successfully",
                position: "topRight",
                timeout: 1200
            });
        } else {
            iziToast.error({
                title: "Error",
                message: "You must be logged in to add tasks",
                position: "topRight",
                timeout: 1200
            });
        }
    } catch {
        iziToast.error({
            title: "Error",
            message: "Server error",
            position: "topRight",
            timeout: 1200
        });
    }
});

const loginBtn = document.querySelector(".loginBtn");
const modal = document.getElementById("loginModal");
const overlay = document.getElementById("overlay");
const closeBtn = document.querySelector(".closeBtn");
const loginForm = document.getElementById("loginForm");

closeBtn.addEventListener("click", closeModal);
overlay.addEventListener("click", closeModal);

loginForm.addEventListener("submit", async e => {
    e.preventDefault();

    const formData = new FormData(loginForm);
    const data = new URLSearchParams(formData);

    try {
        const res = await fetch("/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: data
        });

        const result = await res.json();

        if (result.success) {
            iziToast.success({
                title: "Success",
                message: result.message || "Login successful",
                position: "topRight",
                timeout: 3000
            });

            closeModal();
            setTimeout(() => {
                location.reload();
            }, 1200);
            loginForm.reset();
        } else {
            iziToast.error({
                title: "Error",
                message: result.message || "Username already exists",
                position: "topRight",
                timeout: 3000
            });
        }
    } catch {
        iziToast.error({
            title: "Error",
            message: "Server error",
            position: "topRight",
            timeout: 3000
        });
    }
});

loginBtn.addEventListener("click", async () => {
    if (loginBtn.classList.contains("logout")) {
        const res = await fetch("/logout", { method: "POST" });
        const data = await res.json();

        if (data.success) {
            setTimeout(() => {
                location.reload();
            }, 1200);
        }
    } else {
        openModal();
    }
});

updateCounts();
updateClearButton();
updateEmptyState();