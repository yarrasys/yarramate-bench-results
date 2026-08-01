function isBlank(value) {
  return typeof value !== 'string' || value.trim().length === 0;
}

function isPresent(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

module.exports = { isBlank, isPresent };
