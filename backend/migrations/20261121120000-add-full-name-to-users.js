'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "fullName", {
      type: Sequelize.STRING(100),
      // Existing users have not supplied a name. Registration requires one.
      allowNull: true
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "fullName");
  }
};
