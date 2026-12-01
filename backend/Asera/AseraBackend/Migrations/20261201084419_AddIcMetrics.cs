using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AseraBackend.Migrations
{
    /// <inheritdoc />
    public partial class AddIcMetrics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "IcCodeStats",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TenantId = table.Column<int>(type: "INTEGER", nullable: false),
                    Month = table.Column<DateOnly>(type: "TEXT", nullable: false),
                    StudyType = table.Column<string>(type: "TEXT", nullable: false),
                    Category = table.Column<string>(type: "TEXT", nullable: false),
                    Code = table.Column<string>(type: "TEXT", nullable: false),
                    Label = table.Column<string>(type: "TEXT", nullable: false),
                    Count = table.Column<int>(type: "INTEGER", nullable: false),
                    Matched = table.Column<int>(type: "INTEGER", nullable: false),
                    Missed = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IcCodeStats", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "IcMonthlyMetrics",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TenantId = table.Column<int>(type: "INTEGER", nullable: false),
                    StudyType = table.Column<string>(type: "TEXT", nullable: false),
                    Month = table.Column<DateOnly>(type: "TEXT", nullable: false),
                    Encounters = table.Column<int>(type: "INTEGER", nullable: false),
                    CptSuggested = table.Column<int>(type: "INTEGER", nullable: false),
                    CptAccepted = table.Column<int>(type: "INTEGER", nullable: false),
                    CptSkipped = table.Column<int>(type: "INTEGER", nullable: false),
                    CptRejected = table.Column<int>(type: "INTEGER", nullable: false),
                    CptSystemMissed = table.Column<int>(type: "INTEGER", nullable: false),
                    CptMissingBundled = table.Column<int>(type: "INTEGER", nullable: false),
                    CptOutOfScope = table.Column<int>(type: "INTEGER", nullable: false),
                    PrecisionPct = table.Column<double>(type: "REAL", nullable: false),
                    RecallPct = table.Column<double>(type: "REAL", nullable: false),
                    IcdValidated = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdErrors = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdTrimesterMismatch = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdOcodeUnsupported = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdGaConflict = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdFetusMismatch = table.Column<int>(type: "INTEGER", nullable: false),
                    IcdAdjusted = table.Column<int>(type: "INTEGER", nullable: false),
                    RevCptAccepted = table.Column<decimal>(type: "TEXT", nullable: false),
                    RevAddOn = table.Column<decimal>(type: "TEXT", nullable: false),
                    RevBundled = table.Column<decimal>(type: "TEXT", nullable: false),
                    DenCptDeletions = table.Column<decimal>(type: "TEXT", nullable: false),
                    DenIcdDeletions = table.Column<decimal>(type: "TEXT", nullable: false),
                    DenAddOnAdditions = table.Column<decimal>(type: "TEXT", nullable: false),
                    DenPrimaryAdditions = table.Column<decimal>(type: "TEXT", nullable: false),
                    DenBundleAdditions = table.Column<decimal>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IcMonthlyMetrics", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "IcTenantProfiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TenantId = table.Column<int>(type: "INTEGER", nullable: false),
                    Segment = table.Column<string>(type: "TEXT", nullable: false),
                    Plan = table.Column<string>(type: "TEXT", nullable: false),
                    SubscribedFrom = table.Column<DateOnly>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IcTenantProfiles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IcTenantProfiles_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_IcCodeStats_Category_Month_TenantId",
                table: "IcCodeStats",
                columns: new[] { "Category", "Month", "TenantId" });

            migrationBuilder.CreateIndex(
                name: "IX_IcMonthlyMetrics_TenantId_Month_StudyType",
                table: "IcMonthlyMetrics",
                columns: new[] { "TenantId", "Month", "StudyType" });

            migrationBuilder.CreateIndex(
                name: "IX_IcTenantProfiles_TenantId",
                table: "IcTenantProfiles",
                column: "TenantId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "IcCodeStats");

            migrationBuilder.DropTable(
                name: "IcMonthlyMetrics");

            migrationBuilder.DropTable(
                name: "IcTenantProfiles");
        }
    }
}
