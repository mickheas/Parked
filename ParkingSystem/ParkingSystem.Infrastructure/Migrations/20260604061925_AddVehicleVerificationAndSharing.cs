using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ParkingSystem.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddVehicleVerificationAndSharing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Buildings_User_OwnerId",
                table: "Buildings");

            migrationBuilder.DropForeignKey(
                name: "FK_ParkingSessions_User_UserId",
                table: "ParkingSessions");

            migrationBuilder.DropForeignKey(
                name: "FK_PaymentAccounts_User_UserId",
                table: "PaymentAccounts");

            migrationBuilder.DropForeignKey(
                name: "FK_PendingPayments_User_UserId",
                table: "PendingPayments");

            migrationBuilder.DropForeignKey(
                name: "FK_Receipts_User_UserId",
                table: "Receipts");

            migrationBuilder.DropForeignKey(
                name: "FK_Transactions_User_UserId",
                table: "Transactions");

            migrationBuilder.DropForeignKey(
                name: "FK_Vehicles_User_RegisteredByGuardId",
                table: "Vehicles");

            migrationBuilder.DropForeignKey(
                name: "FK_Vehicles_User_UserId",
                table: "Vehicles");

            migrationBuilder.DropPrimaryKey(
                name: "PK_User",
                table: "User");

            migrationBuilder.RenameTable(
                name: "User",
                newName: "DomainUsers");

            migrationBuilder.AddColumn<bool>(
                name: "IsVerified",
                table: "Vehicles",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddPrimaryKey(
                name: "PK_DomainUsers",
                table: "DomainUsers",
                column: "Id");

            migrationBuilder.CreateTable(
                name: "VehicleDrivers",
                columns: table => new
                {
                    VehicleId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    DriverId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LinkedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VehicleDrivers", x => new { x.VehicleId, x.DriverId });
                    table.ForeignKey(
                        name: "FK_VehicleDrivers_DomainUsers_DriverId",
                        column: x => x.DriverId,
                        principalTable: "DomainUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_VehicleDrivers_Vehicles_VehicleId",
                        column: x => x.VehicleId,
                        principalTable: "Vehicles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_VehicleDrivers_DriverId",
                table: "VehicleDrivers",
                column: "DriverId");

            migrationBuilder.AddForeignKey(
                name: "FK_Buildings_DomainUsers_OwnerId",
                table: "Buildings",
                column: "OwnerId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ParkingSessions_DomainUsers_UserId",
                table: "ParkingSessions",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PaymentAccounts_DomainUsers_UserId",
                table: "PaymentAccounts",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PendingPayments_DomainUsers_UserId",
                table: "PendingPayments",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Receipts_DomainUsers_UserId",
                table: "Receipts",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Transactions_DomainUsers_UserId",
                table: "Transactions",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Vehicles_DomainUsers_RegisteredByGuardId",
                table: "Vehicles",
                column: "RegisteredByGuardId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Vehicles_DomainUsers_UserId",
                table: "Vehicles",
                column: "UserId",
                principalTable: "DomainUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Buildings_DomainUsers_OwnerId",
                table: "Buildings");

            migrationBuilder.DropForeignKey(
                name: "FK_ParkingSessions_DomainUsers_UserId",
                table: "ParkingSessions");

            migrationBuilder.DropForeignKey(
                name: "FK_PaymentAccounts_DomainUsers_UserId",
                table: "PaymentAccounts");

            migrationBuilder.DropForeignKey(
                name: "FK_PendingPayments_DomainUsers_UserId",
                table: "PendingPayments");

            migrationBuilder.DropForeignKey(
                name: "FK_Receipts_DomainUsers_UserId",
                table: "Receipts");

            migrationBuilder.DropForeignKey(
                name: "FK_Transactions_DomainUsers_UserId",
                table: "Transactions");

            migrationBuilder.DropForeignKey(
                name: "FK_Vehicles_DomainUsers_RegisteredByGuardId",
                table: "Vehicles");

            migrationBuilder.DropForeignKey(
                name: "FK_Vehicles_DomainUsers_UserId",
                table: "Vehicles");

            migrationBuilder.DropTable(
                name: "VehicleDrivers");

            migrationBuilder.DropPrimaryKey(
                name: "PK_DomainUsers",
                table: "DomainUsers");

            migrationBuilder.DropColumn(
                name: "IsVerified",
                table: "Vehicles");

            migrationBuilder.RenameTable(
                name: "DomainUsers",
                newName: "User");

            migrationBuilder.AddPrimaryKey(
                name: "PK_User",
                table: "User",
                column: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_Buildings_User_OwnerId",
                table: "Buildings",
                column: "OwnerId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ParkingSessions_User_UserId",
                table: "ParkingSessions",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PaymentAccounts_User_UserId",
                table: "PaymentAccounts",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PendingPayments_User_UserId",
                table: "PendingPayments",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Receipts_User_UserId",
                table: "Receipts",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Transactions_User_UserId",
                table: "Transactions",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Vehicles_User_RegisteredByGuardId",
                table: "Vehicles",
                column: "RegisteredByGuardId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Vehicles_User_UserId",
                table: "Vehicles",
                column: "UserId",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
