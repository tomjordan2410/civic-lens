import type { QueryInterface } from "sequelize";
import type * as SequelizeTypes from "sequelize";
'use strict';


export = {
  async up (queryInterface: QueryInterface, Sequelize: typeof SequelizeTypes) {
    await queryInterface.addColumn("users", "role", {
      type: Sequelize.ENUM("viewer", "editor", "admin"),
        allowNull: false,
        defaultValue: "viewer"
    })
  }
    }