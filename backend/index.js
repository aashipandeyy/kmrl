const path = require("path");
const express = require("express");
const app = express();

require("dotenv").config();

const { dbConnect } = require("./config/database");
const cookieparser = require("cookie-parser");
const cors = require("cors");

const fileUpload = require("express-fileupload");
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp",
  })
);
const PORT = process.env.PORT || 4000;

dbConnect();

app.use(express.json());
app.use(cookieparser());

app.use(
  cors({
    origin: "http://localhost:4000", // Adjust if frontend origin changes
    credentials: true,
  })
);

// Serve frontend static files
app.use(express.static(path.join(__dirname, "public")));

// API routes
const routes = require("./routes/mainRouter");
app.use("/api/v1", routes);


app.listen(PORT, () => {
  console.log("App is running at PORT ", PORT);
});
