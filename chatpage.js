// Global variables
let currentUser = null;
let currentChat = null;
const socket = io();

// Initialize the application
function initApp() {
  // Get current user from URL
  const urlParams = new URLSearchParams(window.location.search);
  currentUser = urlParams.get('user');
  
  if (!currentUser) {
    window.location.href = '/login.html';
    return;
  }

  // Set up the UI
  setupUI();
  loadContacts();
  setupEventListeners();
  
  // Connect to socket.io
  socket.emit('authenticate', { user: currentUser });
}

// Set up the user interface
function setupUI() {
  // Set profile name (remove domain from email)
  const username = currentUser.split('@')[0];
  document.getElementById('profileName').textContent = username;
}

// Set up event listeners
function setupEventListeners() {
  // Message input
  document.getElementById('messageInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });

  // Send button
  document.getElementById('sendBtn').addEventListener('click', sendMessage);

  // Logout button
  document.getElementById('logoutBtn').addEventListener('click', logout);

  // New chat button
  document.getElementById('newChatBtn').addEventListener('click', openAddUserModal);

  // Modal close button
  document.getElementById('closeModal').addEventListener('click', closeAddUserModal);

  // Add contact button
  document.getElementById('addContactBtn').addEventListener('click', addContact);

  // Search contacts
  document.getElementById('searchContacts').addEventListener('input', searchContacts);

  // Search users
  document.getElementById('usernameInput').addEventListener('input', searchUsers);
}

// Socket.io event handlers
socket.on('connect', () => {
  console.log('Connected to socket server');
});

socket.on('newMessage', (message) => {
  if (message.sender === currentChat || message.recipient === currentChat) {
    displayMessage(message);
  }
});

socket.on('contactAdded', (contact) => {
  addContactToUI(contact);
});

// Load contacts from server
async function loadContacts() {
  try {
    const response = await fetch(`/get-contacts?user=${encodeURIComponent(currentUser)}`);
    const contacts = await response.json();
    
    const contactsList = document.getElementById('contactsList');
    contactsList.innerHTML = '';
    
    if (contacts.length === 0) {
      contactsList.innerHTML = '<div class="empty-contacts">No contacts yet. Add someone!</div>';
    } else {
      contacts.forEach(contact => {
        addContactToUI(contact);
      });
    }
  } catch (error) {
    console.error('Error loading contacts:', error);
  }
}

// Add a contact to the UI
function addContactToUI(contact) {
  const contactsList = document.getElementById('contactsList');
  
  // Remove empty message if it exists
  const emptyMsg = contactsList.querySelector('.empty-contacts');
  if (emptyMsg) contactsList.removeChild(emptyMsg);
  
  const contactElement = document.createElement('div');
  contactElement.className = 'contact';
  contactElement.innerHTML = `
    <img src="default.png" alt="${contact.username}">
    <div class="contact-info">
      <h4>${contact.username || contact.email.split('@')[0]}</h4>
      <p class="last-message">Tap to chat</p>
    </div>
    <span class="time"></span>
  `;
  
  // Add click event to start chat
  contactElement.addEventListener('click', () => {
    startChat(contact.email);
  });
  
  contactsList.appendChild(contactElement);
}

// Start a chat with a contact
function startChat(contactEmail) {
  currentChat = contactEmail;
  
  // Update UI
  document.getElementById('emptyChat').style.display = 'none';
  document.getElementById('activeChat').style.display = 'flex';
  
  // Set contact name in header
  const contactName = contactEmail.split('@')[0];
  document.getElementById('contactName').textContent = contactName;
  
  // Load chat history
  loadChatHistory(contactEmail);
}

// Load chat history from server
async function loadChatHistory(contactEmail) {
  try {
    const response = await fetch(`/get-messages?user=${currentUser}&contact=${contactEmail}`);
    const messages = await response.json();
    
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
    
    messages.forEach(message => {
      displayMessage(message);
    });
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
  } catch (error) {
    console.error('Error loading chat history:', error);
  }
}

// Display a message in the chat
function displayMessage(message) {
  const chatMessages = document.getElementById('chatMessages');
  const messageDiv = document.createElement('div');
  
  messageDiv.className = `message ${message.sender === currentUser ? 'outgoing' : 'incoming'}`;
  messageDiv.textContent = message.content;
  
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Send a message
async function sendMessage() {
  const input = document.getElementById('messageInput');
  const message = input.value.trim();
  
  if (message === '' || !currentChat) return;
  
  try {
    // Create message object
    const newMessage = {
      sender: currentUser,
      recipient: currentChat,
      content: message,
      timestamp: new Date().toISOString()
    };
    
    // Send to server
    socket.emit('sendMessage', newMessage);
    
    // Display locally
    displayMessage(newMessage);
    
    // Clear input
    input.value = '';
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

// Open add user modal
function openAddUserModal() {
  document.getElementById('addUserModal').style.display = 'flex';
}

// Close add user modal
function closeAddUserModal() {
  document.getElementById('addUserModal').style.display = 'none';
  document.getElementById('usernameInput').value = '';
  document.getElementById('searchResults').innerHTML = '';
}

// Search for users to add
async function searchUsers() {
  const query = document.getElementById('usernameInput').value.trim();
  
  if (query.length < 3) {
    document.getElementById('searchResults').innerHTML = '';
    return;
  }
  
  try {
    const response = await fetch(`/search-users?query=${encodeURIComponent(query)}`);
    const results = await response.json();
    
    const searchResults = document.getElementById('searchResults');
    searchResults.innerHTML = '';
    
    if (results.length === 0) {
      searchResults.innerHTML = '<div class="no-results">No users found</div>';
      return;
    }
    
    results.forEach(user => {
      const resultElement = document.createElement('div');
      resultElement.className = 'search-result';
      resultElement.textContent = user.email;
      resultElement.addEventListener('click', () => {
        document.getElementById('usernameInput').value = user.email;
      });
      searchResults.appendChild(resultElement);
    });
  } catch (error) {
    console.error('Error searching users:', error);
  }
}

// Add a new contact
async function addContact() {
  const contactEmail = document.getElementById('usernameInput').value.trim();
  
  if (!contactEmail) return;
  
  try {
    const response = await fetch('/add-contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        currentUser: currentUser,
        contactEmail: contactEmail
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      addContactToUI({ email: contactEmail });
      closeAddUserModal();
    } else {
      alert(result.message || 'Failed to add contact');
    }
  } catch (error) {
    console.error('Error adding contact:', error);
  }
}

// Search existing contacts
function searchContacts() {
  const query = document.getElementById('searchContacts').value.toLowerCase();
  const contacts = document.querySelectorAll('.contact');
  
  contacts.forEach(contact => {
    const name = contact.querySelector('h4').textContent.toLowerCase();
    if (name.includes(query)) {
      contact.style.display = 'flex';
    } else {
      contact.style.display = 'none';
    }
  });
}

// Logout
function logout() {
  socket.emit('logout', { user: currentUser });
  window.location.href = '/login.html';
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);