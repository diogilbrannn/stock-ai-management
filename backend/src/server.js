const config = require('./config');
const { createApp } = require('./app');

const { app } = createApp();

app.listen(config.port, config.host, () => {
  console.log(
    `Stock AI Management API [${config.nodeEnv}] running on http://${config.host}:${config.port}`
  );
});
