const { MongoClient } = require("mongodb");

const uri = "mongodb://localhost:27017"; // Local MongoDB URI
const client = new MongoClient(uri);

async function connectDB() {
    try {
        await client.connect();
        console.log("Connected to Local MongoDB");

        const db = client.db("myLocalDB"); // Change database name
        const collection = db.collection("users"); // Change collection name

        // Insert a sample user
        const result = await collection.insertOne({ name: "Alice", age: 25 });
        console.log("Inserted User ID:", result.insertedId);

        // Retrieve users
        const users = await collection.find().toArray();
        console.log("Users:", users);
    } catch (err) {
        console.error("Connection error:", err);
    } finally {
        await client.close();
    }
}

connectDB();
