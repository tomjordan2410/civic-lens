import type { Optional } from "sequelize";
import type { VoteModel, VoteAttributes } from "../types";
import { db, DataTypes } from "../db";

const Vote = db.define<VoteModel, Optional<VoteAttributes, "id" | "createdAt" | "updatedAt">>("vote", {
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

export { Vote };