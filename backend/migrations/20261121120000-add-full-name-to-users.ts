import type { QueryInterface } from "sequelize";
import type * as SequelizeTypes from "sequelize";
'use strict';


export = {
  async up(queryInterface: QueryInterface, Sequelize: typeof SequelizeTypes) {
    await queryInterface.addColumn("users", "fullName", {
      type: Sequelize.STRING(100),
      // Existing users have not supplied a name. Registration requires one.
      allowNull: true
    });
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.removeColumn("users", "fullName");
  }
};
