using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NeetPrepAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddMcqSupport : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CorrectOptions",
                table: "Questions",
                type: "text",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<string>(
                name: "QuestionType",
                table: "Questions",
                type: "text",
                nullable: false,
                defaultValue: "SCQ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "CorrectOptions", table: "Questions");
            migrationBuilder.DropColumn(name: "QuestionType", table: "Questions");
        }
    }
}
