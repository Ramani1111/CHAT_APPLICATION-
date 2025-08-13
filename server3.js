require('dotenv').config();
const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcrypt');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const client = new MongoClient(process.env.MONGODB_URI);
const dbName = process.env.DB_NAME;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'HTML')));

async function connect() {
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    const db = client.db(dbName);
    await db.createCollection('messages'); // Ensure messages collection exists
    console.log('✅ messages collection initialized or verified');
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err);
    process.exit(1);
  }
}

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'HTML', 'main1.html')));
app.get('/login.html', (req, res) => res.sendFile(path.join(__dirname, 'HTML', 'login.html')));
app.get('/register.html', (req, res) => res.sendFile(path.join(__dirname, 'HTML', 'register.html')));
app.get('/chatpage.html', (req, res) => res.sendFile(path.join(__dirname, 'HTML', 'chatpage.html')));

// Test endpoint to manually insert a message
app.post('/test-insert-message', async (req, res) => {
  const { from, to, text } = req.body;
  const db = client.db(dbName);
  const messages = db.collection('messages');
  try {
    const timestamp = new Date();
    const doc = await messages.insertOne({
      from,
      to,
      text,
      timestamp,
      edited: false,
      deleted: false
    });
    console.log('Test message inserted:', { _id: doc.insertedId, from, to, text, timestamp });
    res.json({ success: true, message: 'Test message inserted', _id: doc.insertedId });
  } catch (err) {
    console.error('❌ Error in test-insert-message:', err);
    res.status(500).json({ success: false, error: 'Failed to insert test message' });
  }
});

// Register
app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  const db = client.db(dbName);
  const users = db.collection('users');
  try {
    const existing = await users.findOne({ email });
    if (existing) return res.status(400).send('Email already registered.');
    const hashedPassword = await bcrypt.hash(password, 10);
    await users.insertOne({ username, email, password: hashedPassword, contacts: [], profilePicture: '' });
    res.send('Registration successful!');
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error.');
  }
});

// Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const db = client.db(dbName);
  const users = db.collection('users');
  try {
    const user = await users.findOne({ email });
    if (!user) return res.status(401).send('User not found.');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).send('Invalid password.');
    res.redirect(`/chatpage.html?user=${encodeURIComponent(user.username)}`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal server error.');
  }
});

// Add Contact
app.post('/add-contact', async (req, res) => {
  const { username, contactUsername } = req.body;
  const db = client.db(dbName);
  const users = db.collection('users');
  try {
    const currentUser = await users.findOne({ username });
    const contactUser = await users.findOne({ username: contactUsername });
    if (!currentUser || !contactUser || username === contactUsername) {
      return res.json({ success: false, error: 'Invalid contact.' });
    }
    if (currentUser.contacts?.includes(contactUsername)) {
      return res.json({ success: false, error: 'Already added.' });
    }
    await users.updateOne({ username }, { $addToSet: { contacts: contactUsername } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: 'Internal error.' });
  }
});

// Remove Contact
app.post('/remove-contact', async (req, res) => {
  const { username, contactUsername } = req.body;
  const db = client.db(dbName);
  const users = db.collection('users');
  try {
    const currentUser = await users.findOne({ username });
    if (!currentUser || !currentUser.contacts?.includes(contactUsername)) {
      return res.json({ success: false, error: 'Contact not found.' });
    }
    await users.updateOne({ username }, { $pull: { contacts: contactUsername } });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: 'Internal error.' });
  }
});

// Get Contacts
app.post('/get-contacts', async (req, res) => {
  const { username } = req.body;
  const db = client.db(dbName);
  const users = db.collection('users');
  try {
    const user = await users.findOne({ username });
    res.json({ success: !!user, contacts: user?.contacts || [], error: user ? null : 'User not found.' });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: 'Error fetching contacts.' });
  }
});

// Get Messages
app.post('/get-messages', async (req, res) => {
  const { username, chatPartner } = req.body;
  const db = client.db(dbName);
  const messages = db.collection('messages');
  try {
    const allMessages = await messages
      .find({
        $or: [
          { from: username, to: chatPartner },
          { from: chatPartner, to: username }
        ],
        deleted: { $ne: true }
      })
      .sort({ timestamp: 1 })
      .toArray();
    console.log('Fetched messages:', allMessages.map(m => ({ text: m.text, timestamp: m.timestamp, from: m.from, to: m.to })));
    res.json({ success: true, messages: allMessages });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: 'Error loading messages.' });
  }
});

// Get Last Message for Each Contact
app.post('/get-last-messages', async (req, res) => {
  const { username } = req.body;
  const db = client.db(dbName);
  const messages = db.collection('messages');
  try {
    const contacts = await client
      .db(dbName)
      .collection('users')
      .findOne({ username })
      .then((user) => user?.contacts || []);

    const lastMessages = await Promise.all(
      contacts.map(async (contact) => {
        const lastMessage = await messages
          .find({
            $or: [
              { from: username, to: contact },
              { from: contact, to: username }
            ],
            deleted: { $ne: true }
          })
          .sort({ timestamp: -1 })
          .limit(1)
          .toArray();
        return {
          contact,
          lastMessage: lastMessage[0] || null
        };
      })
    );

    console.log('Last messages:', lastMessages);
    res.json({ success: true, lastMessages });
  } catch (err) {
    console.error(err);
    res.json({ success: false, error: 'Error fetching last messages.' });
  }
});

const onlineUsers = new Map();

// SOCKET.IO
io.on('connection', (socket) => {
  console.log('🔌 A user connected');

  socket.on('register-user', (username) => {
    onlineUsers.set(username, socket.id);
    console.log(`✅ ${username} connected with socket ${socket.id}`);
  });

  // Send message
  socket.on('send-message', async ({ from, to, message }) => {
    console.log('Received send-message event:', { from, to, message }); // Debug incoming data
    if (!from || !to || !message) {
      console.error('❌ Missing required fields in send-message:', { from, to, message });
      return;
    }
    const db = client.db(dbName);
    const messages = db.collection('messages');
    const timestamp = new Date();
    try {
      const doc = await messages.insertOne({
        from,
        to,
        text: message,
        timestamp,
        edited: false,
        deleted: false
      });
      console.log('Stored message in MongoDB:', { _id: doc.insertedId, text: message, from, to, timestamp });
      const messageData = {
        _id: doc.insertedId,
        from,
        to,
        text: message,
        timestamp,
        edited: false,
        deleted: false
      };
      const toSocket = onlineUsers.get(to);
      const fromSocket = onlineUsers.get(from);
      if (toSocket) io.to(toSocket).emit('receive-message', messageData);
      if (fromSocket) io.to(fromSocket).emit('receive-message', messageData);
    } catch (err) {
      console.error('❌ Error storing message in MongoDB:', err);
    }
  });

  // Edit message
  socket.on('edit-message', async ({ messageId, newText, from, to }) => {
    const db = client.db(dbName);
    const messages = db.collection('messages');
    try {
      const objectId = new ObjectId(messageId);
      const message = await messages.findOne({ _id: objectId });
      if (!message) {
        console.log('❌ Message not found.');
        return;
      }
      const updatedMessage = await messages.updateOne(
        { _id: objectId },
        { $set: { text: newText, edited: true } }
      );
      if (updatedMessage.modifiedCount === 0) {
        console.log('❌ Message not found or no changes made.');
        return;
      }
      const updatedMessageData = {
        _id: messageId,
        newText,
        edited: true,
        from,
        to
      };
      console.log('Edited message in MongoDB:', { _id: messageId, newText });
      const toSocket = onlineUsers.get(to);
      const fromSocket = onlineUsers.get(from);
      if (toSocket) io.to(toSocket).emit('message-edited', updatedMessageData);
      if (fromSocket) io.to(fromSocket).emit('message-edited', updatedMessageData);
    } catch (err) {
      console.error('Error editing message:', err);
    }
  });

  // Delete message
  socket.on('delete-message', async (data) => {
    if (!data || typeof data !== 'object') {
      console.error('❌ Invalid delete-message data:', data);
      return;
    }
    const { messageId, from, to } = data;
    if (!messageId || !from || !to) {
      console.error('❌ Missing delete-message fields:', { messageId, from, to });
      return;
    }
    const db = client.db(dbName);
    const messages = db.collection('messages');
    try {
      const objectId = new ObjectId(messageId);
      const message = await messages.findOne({ _id: objectId });
      if (!message) {
        console.log('❌ Message not found for deletion:', messageId);
        return;
      }
      const result = await messages.deleteOne({ _id: objectId });
      if (result.deletedCount === 0) {
        console.log('❌ Message not deleted:', messageId);
        return;
      }
      const deletionData = { _id: messageId };
      console.log('Deleted message from MongoDB:', { _id: messageId });
      const toSocket = onlineUsers.get(to);
      const fromSocket = onlineUsers.get(from);
      console.log(`✅ Message ${messageId} deleted, notifying users: ${from}, ${to}`);
      if (toSocket) io.to(toSocket).emit('message-deleted', deletionData);
      if (fromSocket) io.to(fromSocket).emit('message-deleted', deletionData);
    } catch (err) {
      console.error('Error deleting message:', err);
    }
  });

  // Typing indicator
  socket.on('typing', ({ from, to }) => {
    const toSocket = onlineUsers.get(to);
    if (toSocket) {
      io.to(toSocket).emit('typing', { from });
    }
  });

  // Disconnect event
  socket.on('disconnect', () => {
    for (let [username, id] of onlineUsers.entries()) {
      if (id === socket.id) {
        onlineUsers.delete(username);
        console.log(`🔌 ${username} disconnected`);
        break;
      }
    }
  });
});

// Start server
connect()
  .then(() => {
    server.listen(3000, () => {
      console.log('Server started on http://localhost:3000');
    });
  })
  .catch(console.error);