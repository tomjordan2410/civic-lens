const { db, DataTypes } = require("../db")

const Issues = db.define("issues", {
    title: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    description: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "",
    validate: {
        isIn: [[
            "",
            "Roads & Potholes",
            "Pavements & Accessibility",
            "Street Lighting",
            "Waste & Recycling",
            "Water & Drainage",
            "Parks & Green Spaces",
            "Traffic & Parking",
            "Public Transport",
            "Public Property & Facilities",
            "Graffiti & Vandalism",
            "Noise & Pollution",
            "Community Safety",
            "Animals & Pests",
            "Other"
        ]]
    }
    },
    status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "Open",
        validate: {
            isIn: [["Open",
                "Resolved"
            ]]
        }
    },
    votes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    }
    },
    {
    timestamps: true 
    }
)

module.exports = { Issues }