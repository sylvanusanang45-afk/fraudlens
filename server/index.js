
require("dotenv").config();

const { createApp } = require("./server");

const app = createApp();
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`FraudLens API running at http://localhost:${PORT}`);
});
