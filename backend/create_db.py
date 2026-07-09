import sqlite3
import os

# Get current project folder
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Database path
DB_FOLDER = os.path.join(BASE_DIR, "database")
DB_PATH = os.path.join(DB_FOLDER, "company.db")

# Create database folder if it doesn't exist
os.makedirs(DB_FOLDER, exist_ok=True)

# Connect to SQLite
conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Create table
cursor.execute("""
CREATE TABLE IF NOT EXISTS customers(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    age INTEGER,
    city TEXT,
    email TEXT
)
""")

# Check if data already exists
cursor.execute("SELECT COUNT(*) FROM customers")
count = cursor.fetchone()[0]

# Insert sample data only once
if count == 0:
    customers = [
        ("Ali", 23, "Lahore", "ali@gmail.com"),
        ("Ahmed", 25, "Islamabad", "ahmed@gmail.com"),
        ("Sara", 22, "Karachi", "sara@gmail.com"),
        ("Usman", 27, "Lahore", "usman@gmail.com"),
        ("Ayesha", 24, "Faisalabad", "ayesha@gmail.com")
    ]

    cursor.executemany("""
    INSERT INTO customers(name, age, city, email)
    VALUES (?, ?, ?, ?)
    """, customers)

    print("✅ Sample data inserted.")

else:
    print("ℹ️ Data already exists.")

# Save changes
conn.commit()

# Close connection
conn.close()

print("✅ Database Created Successfully!")
print(f"Database Location: {DB_PATH}")
