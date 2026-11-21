"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateObjectId = void 0;
const mongoose_1 = require("mongoose");
const generateObjectId = () => {
    return new mongoose_1.Types.ObjectId();
};
exports.generateObjectId = generateObjectId;
