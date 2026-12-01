const { db, DataTypes } = require("../db");

const Vote = db.define("vote", {
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    issueId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    indexes: [
        {
            unique: true,
            fields: ["userId", "issueId"]
        }
    ]
});

module.exports = { Vote };