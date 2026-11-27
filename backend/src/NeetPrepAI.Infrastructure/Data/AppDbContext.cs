using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using NeetPrepAI.Core.Entities;

namespace NeetPrepAI.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<MockTest> MockTests => Set<MockTest>();
    public DbSet<MockTestQuestion> MockTestQuestions => Set<MockTestQuestion>();
    public DbSet<TestAttempt> TestAttempts => Set<TestAttempt>();
    public DbSet<AttemptQuestionMetric> AttemptQuestionMetrics => Set<AttemptQuestionMetric>();
    public DbSet<TestSchedule> TestSchedules => Set<TestSchedule>();
    public DbSet<MistakeEntry> MistakeEntries => Set<MistakeEntry>();
    public DbSet<PracticeSession> PracticeSessions => Set<PracticeSession>();
    public DbSet<LearningProgress> LearningProgresses => Set<LearningProgress>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<MockTestQuestion>()
            .HasKey(x => new { x.MockTestId, x.QuestionId });

        builder.Entity<Question>()
            .Property(q => q.Options)
            .HasColumnType("jsonb");

        builder.Entity<Question>()
            .Property(q => q.CorrectOptions)
            .HasColumnType("jsonb");

        builder.Entity<TestAttempt>()
            .Property(a => a.Answers)
            .HasColumnType("jsonb");

        builder.Entity<TestAttempt>()
            .Property(a => a.MarkedForReview)
            .HasColumnType("jsonb");

        builder.Entity<AttemptQuestionMetric>()
            .HasOne(m => m.Attempt)
            .WithMany(a => a.QuestionMetrics)
            .HasForeignKey(m => m.AttemptId);

        builder.Entity<AttemptQuestionMetric>()
            .HasIndex(m => new { m.AttemptId, m.QuestionId })
            .IsUnique();

        builder.Entity<PracticeSession>()
            .Property(p => p.QuestionIds)
            .HasColumnType("jsonb");

        builder.Entity<PracticeSession>()
            .Property(p => p.Answers)
            .HasColumnType("jsonb");

        builder.Entity<LearningProgress>()
            .HasIndex(l => new { l.UserId, l.Subject, l.Chapter })
            .IsUnique();
    }
}
