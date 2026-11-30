"use strict";

const { handle } = require("../lib/http");

module.exports = function api(req, res) {
  return handle(req, res);
};
