using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace NeetPrepAI.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddAttemptMetrics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CorrectCount",
                table: "TestAttempts",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "IncorrectCount",
                table: "TestAttempts",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<List<Guid>>(
                name: "MarkedForReview",
                table: "TestAttempts",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'[]'::jsonb");

            migrationBuilder.AddColumn<int>(
                name: "SkippedCount",
                table: "TestAttempts",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "AttemptQuestionMetrics",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AttemptId = table.Column<Guid>(type: "uuid", nullable: false),
                    QuestionId = table.Column<Guid>(type: "uuid", nullable: false),
                    TimeSpentSeconds = table.Column<int>(type: "integer", nullable: false),
                    WasMarkedForReview = table.Column<bool>(type: "boolean", nullable: false),
                    WasAnswered = table.Column<bool>(type: "boolean", nullable: false),
                    WasCorrect = table.Column<bool>(type: "boolean", nullable: false),
                    GivenAnswer = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AttemptQuestionMetrics", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AttemptQuestionMetrics_Questions_QuestionId",
                        column: x => x.QuestionId,
                        principalTable: "Questions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AttemptQuestionMetrics_TestAttempts_AttemptId",
                        column: x => x.AttemptId,
                        principalTable: "TestAttempts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AttemptQuestionMetrics_AttemptId_QuestionId",
                table: "AttemptQuestionMetrics",
                columns: new[] { "AttemptId", "QuestionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AttemptQuestionMetrics_QuestionId",
                table: "AttemptQuestionMetrics",
                column: "QuestionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AttemptQuestionMetrics");

            migrationBuilder.DropColumn(
                name: "CorrectCount",
                table: "TestAttempts");

            migrationBuilder.DropColumn(
                name: "IncorrectCount",
                table: "TestAttempts");

            migrationBuilder.DropColumn(
                name: "MarkedForReview",
                table: "TestAttempts");

            migrationBuilder.DropColumn(
                name: "SkippedCount",
                table: "TestAttempts");
        }
    }
}
