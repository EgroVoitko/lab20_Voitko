const list = document.getElementById('todo-list')
const itemCountSpan = document.getElementById('item-count')
const uncheckedCountSpan = document.getElementById('unchecked-count')
const loadingElement = document.getElementById('loading')
const errorElement = document.getElementById('error')

// Add event listener for the New Todo button
document.getElementById('new-todo-btn').addEventListener('click', async () => {
    const text = prompt('Введіть нове завдання:')
    if (text) {
        try {
            const todo = {
                text: text,
                checked: false
            }
            const id = await addTodo(todo)
            if (id) {
                await loadTodos()
            }
        } catch (error) {
            console.error("Error adding new todo:", error)
            showError('Error adding new todo. Please try again.')
        }
    }
})

// Event delegation for todo list
list.addEventListener('click', async (e) => {
    const target = e.target
    
    if (target.matches('input[type="checkbox"]')) {
        await checkTodo(target.id)
    } else if (target.matches('.btn-danger')) {
        const todoId = target.closest('li').querySelector('input[type="checkbox"]').id
        await deleteTodo(todoId)
    }
})

// Структура для зберігання справ
let todos = []

const FIREBASE_URL = 'https://todo-fd9d5-default-rtdb.firebaseio.com/todos.json'

// Показ/приховування індикатора завантаження
function showLoading(show) {
    loadingElement.style.display = show ? 'block' : 'none'
}

// Показ/приховування помилки
function showError(message) {
    errorElement.textContent = message
    errorElement.style.display = message ? 'block' : 'none'
}

// Завантаження даних з Realtime Database
async function loadTodos() {
    showLoading(true)
    showError('')
    try {
        const response = await fetch(FIREBASE_URL)
        const data = await response.json()
        
        if (data) {
            todos = Object.entries(data).map(([id, todo]) => ({
                id,
                ...todo
            }))
        } else {
            todos = []
        }
        
        render(todos)
        updateCounter()
    } catch (error) {
        console.error('Error loading todos:', error)
        showError('Error loading todos. Please try again.')
    } finally {
        showLoading(false)
    }
}

// Додавання нової справи в БД
async function addTodo(todo) {
    showLoading(true)
    showError('')
    try {
        const response = await fetch(FIREBASE_URL, {
            method: 'POST',
            body: JSON.stringify({
                text: todo.text,
                checked: todo.checked
            }),
            headers: {
                'Content-Type': 'application/json'
            }
        })
        const data = await response.json()
        return data.name // Firebase повертає згенерований ID в полі name
    } catch (error) {
        console.error('Error adding todo:', error)
        showError('Error adding todo. Please try again.')
        throw error
    } finally {
        showLoading(false)
    }
}

// Оновлення справи в БД
async function updateTodo(id, updates) {
    showLoading(true)
    showError('')
    try {
        await fetch(`https://todo-fd9d5-default-rtdb.firebaseio.com/todos/${id}.json`, {
            method: 'PATCH',
            body: JSON.stringify(updates),
            headers: {
                'Content-Type': 'application/json'
            }
        })
        await loadTodos() // Оновлюємо список
    } catch (error) {
        console.error('Error updating todo:', error)
        showError('Error updating todo. Please try again.')
        throw error
    } finally {
        showLoading(false)
    }
}

function renderTodo(todo) {
    const checkedClass = todo.checked ? 'text-success text-decoration-line-through' : ''
    return `
        <li class="list-group-item">
            <input type="checkbox" class="form-check-input me-2" id="${todo.id}" 
                ${todo.checked ? 'checked' : ''} />
            <label for="${todo.id}"><span class="${checkedClass}">${todo.text}</span></label>
            <button class="btn btn-danger btn-sm float-end">delete</button>
        </li>
    `
}

function render(todos) {
    const todoHTML = todos.map(todo => renderTodo(todo)).join('')
    list.innerHTML = todoHTML
}

function updateCounter() {
    itemCountSpan.textContent = todos.length
    const uncheckedCount = todos.filter(todo => !todo.checked).length
    uncheckedCountSpan.textContent = uncheckedCount
}

async function deleteTodo(id) {
    showLoading(true)
    showError('')
    try {
        await fetch(`https://todo-fd9d5-default-rtdb.firebaseio.com/todos/${id}.json`, {
            method: 'DELETE'
        })
        await loadTodos() // Оновлюємо список після видалення
    } catch (error) {
        console.error('Error deleting todo:', error)
        showError('Error deleting todo. Please try again.')
    } finally {
        showLoading(false)
    }
}

async function checkTodo(id) {
    const todo = todos.find(todo => todo.id === id)
    if (todo) {
        try {
            await updateTodo(id, { checked: !todo.checked })
        } catch (error) {
            console.error('Error updating todo:', error)
            showError('Error updating todo status. Please try again.')
        }
    }
}

// Завантаження даних при запуску сторінки
loadTodos()
