using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NeetPrepAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSpacedRepetitionFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "NextReviewAt",
                table: "LearningProgresses",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ReviewIntervalDays",
                table: "LearningProgresses",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "NextReviewAt",
                table: "LearningProgresses");

            migrationBuilder.DropColumn(
                name: "ReviewIntervalDays",
                table: "LearningProgresses");
        }
    }
}
