module.exports = (value = 'http://127.0.0.1:8000') => {
  const match = /^http:\/\/127\.0\.0\.1:([1-9]\d{3,4})\/?$/.exec(value);
  if (!match || Number(match[1]) < 1024 || Number(match[1]) > 65535)
    throw Error('Use an IPv4 loopback HTTP origin with an unprivileged port');
  return new URL(value).href;
};
