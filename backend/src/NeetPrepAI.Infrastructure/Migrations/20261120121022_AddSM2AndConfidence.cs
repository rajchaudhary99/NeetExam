using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NeetPrepAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSM2AndConfidence : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ConfidenceRating",
                table: "LearningProgresses",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<double>(
                name: "EasinessFactor",
                table: "LearningProgresses",
                type: "double precision",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "Note",
                table: "LearningProgresses",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RepetitionCount",
                table: "LearningProgresses",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ConfidenceRating",
                table: "LearningProgresses");

            migrationBuilder.DropColumn(
                name: "EasinessFactor",
                table: "LearningProgresses");

            migrationBuilder.DropColumn(
                name: "Note",
                table: "LearningProgresses");

            migrationBuilder.DropColumn(
                name: "RepetitionCount",
                table: "LearningProgresses");
        }
    }
}
