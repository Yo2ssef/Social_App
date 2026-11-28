"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivacyEnum = exports.ReactionEnum = void 0;
var ReactionEnum;
(function (ReactionEnum) {
    ReactionEnum["LIKE"] = "like";
    ReactionEnum["LOVE"] = "love";
    ReactionEnum["HAPPY"] = "happy";
    ReactionEnum["SAD"] = "sad";
})(ReactionEnum || (exports.ReactionEnum = ReactionEnum = {}));
var PrivacyEnum;
(function (PrivacyEnum) {
    PrivacyEnum[PrivacyEnum["PUBLIC"] = 0] = "PUBLIC";
    PrivacyEnum[PrivacyEnum["FREINDS"] = 1] = "FREINDS";
    PrivacyEnum[PrivacyEnum["ONLY_ME"] = 2] = "ONLY_ME";
})(PrivacyEnum || (exports.PrivacyEnum = PrivacyEnum = {}));
