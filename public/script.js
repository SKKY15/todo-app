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
        }
    } else {
        if (emptyMsg) emptyMsg.remove();
    }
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
            } 
            else if (currentFilter === "active") {
                task.style.display = completed ? "none" : "flex";
            } 
            else if (currentFilter === "completed") {
                task.style.display = completed ? "flex" : "none";
            }
        });

        updateEmptyState();
    });
});


document.addEventListener("click", async (e) => {

    
    const deleteBtn = e.target.closest(".delete");
    if (deleteBtn) {
        const taskDiv = deleteBtn.closest(".tasks");
        const id = deleteBtn.dataset.id;

        const res = await fetch(`/delete/${id}`, { method: "POST" });
        const data = await res.json();

        if (data.success) {
            taskDiv.remove();
            updateCounts();
            updateClearButton();
            updateEmptyState();
        }
        return;
    }

    
    const clearBtn = e.target.closest(".clear-btn");
    if (clearBtn) {
        if (!confirm("Clear all completed tasks?")) return;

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
        }
        return;
    }
});


document.addEventListener("change", async (e) => {
    const checkbox = e.target.closest(".toggle");
    if (!checkbox) return;

    const id = checkbox.dataset.id;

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

        updateCounts();
        updateClearButton();
        updateEmptyState();
    }
});


const form = document.getElementById("taskForm");
const input = document.getElementById("task");
const container = document.querySelector(".th_container");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = input.value.trim();
    if (!text) return;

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

        const div = document.createElement("div");
        div.className = "tasks";
        div.setAttribute("data-completed", "false");
        div.style = "display:flex;align-items:center;gap:10px;width:100%;padding:10px;";

        div.innerHTML = `
            <input type="checkbox" class="toggle" data-id="${task._id}">
            <span>${task.text}</span>
            <button class="delete" data-id="${task._id}" style="margin-left:auto;background:transparent;border:none;color:grey;cursor:pointer;">
                <i class="fas fa-trash"></i>
            </button>
        `;

        container.appendChild(div);
        input.value = "";

        updateCounts();
        updateClearButton();
        updateEmptyState();
    }
});


updateCounts();
updateClearButton();
updateEmptyState();