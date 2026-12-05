const { resolveAppEnvInfo } = require('./babelEnvPlugin');

module.exports = function (api) {
  api.cache.using(() => {
    const info = resolveAppEnvInfo(__dirname);
    return `${info.target}:${info.rawContent}`;
  });

  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [[require('./babelEnvPlugin'), { projectRoot: __dirname }]],
  };
};
