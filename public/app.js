const message = document.querySelector("#message");
const usersTable = document.querySelector("#usersTable");
const count = document.querySelector("#count");
const singleUser = document.querySelector("#singleUser");

const showMessage = (text, type = "success") => {
  message.textContent = text;
  message.className = `message ${type}`;
};

const clearMessage = () => {
  message.textContent = "";
  message.className = "message";
};

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
};

const userPayload = (id, name, totalPercentage) => ({
  id: id.trim(),
  name: name.trim(),
  totalPercentage: Number(totalPercentage)
});

const renderUsers = (users) => {
  count.textContent = `${users.length} user${users.length === 1 ? "" : "s"}`;

  if (!users.length) {
    usersTable.innerHTML = `
      <tr>
        <td colspan="4" class="muted">No users found.</td>
      </tr>
    `;
    return;
  }

  usersTable.innerHTML = users
    .map((user) => `
      <tr>
        <td>${user.id || ""}</td>
        <td>${user.name || ""}</td>
        <td>${user.totalPercentage ?? 0}</td>
        <td class="muted">${user._id || ""}</td>
      </tr>
    `)
    .join("");
};

const loadUsers = async () => {
  const users = await requestJson("/users");
  renderUsers(users);
};

document.querySelector("#refreshBtn").addEventListener("click", async () => {
  try {
    clearMessage();
    await loadUsers();
    showMessage("Users refreshed.");
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#createForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const payload = userPayload(
      document.querySelector("#createId").value,
      document.querySelector("#createName").value,
      document.querySelector("#createPercentage").value
    );

    await requestJson("/users", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    event.target.reset();
    await loadUsers();
    showMessage("User created.");
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#findForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const id = document.querySelector("#findId").value.trim();
    const user = await requestJson(`/users/${encodeURIComponent(id)}`);
    singleUser.textContent = JSON.stringify(user, null, 2);
    showMessage("User found.");
  } catch (error) {
    singleUser.textContent = "";
    showMessage(error.message, "error");
  }
});

document.querySelector("#updateForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const currentId = document.querySelector("#updateCurrentId").value.trim();
    const newId = document.querySelector("#updateNewId").value.trim();
    const payload = userPayload(
      newId || currentId,
      document.querySelector("#updateName").value,
      document.querySelector("#updatePercentage").value
    );

    await requestJson(`/users/${encodeURIComponent(currentId)}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    await loadUsers();
    showMessage("User updated.");
  } catch (error) {
    showMessage(error.message, "error");
  }
});

document.querySelector("#deleteForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const id = document.querySelector("#deleteId").value.trim();
    await requestJson(`/users/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    event.target.reset();
    await loadUsers();
    showMessage("User deleted.");
  } catch (error) {
    showMessage(error.message, "error");
  }
});

loadUsers().catch((error) => {
  showMessage(error.message, "error");
});
