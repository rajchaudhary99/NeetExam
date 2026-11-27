using Amazon.S3;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NeetPrepAI.Core.Entities;
using NeetPrepAI.Core.Interfaces;
using NeetPrepAI.Infrastructure.Data;
using NeetPrepAI.Infrastructure.Services;
using StackExchange.Redis;

namespace NeetPrepAI.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration config)
    {
        // Enable dynamic JSON for List<string> JSONB columns (Npgsql 8+)
        Npgsql.NpgsqlConnection.GlobalTypeMapper.EnableDynamicJson();

        services.AddDbContext<AppDbContext>(opt =>
            opt.UseNpgsql(config.GetConnectionString("Postgres")));

        // AddIdentityCore avoids registering cookie-based Identity UI
        // which would intercept 401s and redirect to /Identity/Account/Login
        services.AddIdentityCore<ApplicationUser>(opt =>
        {
            opt.Password.RequireNonAlphanumeric = false;
            opt.Password.RequiredLength = 6;
        })
        .AddRoles<IdentityRole>()
        .AddEntityFrameworkStores<AppDbContext>()
        .AddSignInManager<SignInManager<ApplicationUser>>()
        .AddDefaultTokenProviders();

        services.AddSingleton<IConnectionMultiplexer>(_ =>
            ConnectionMultiplexer.Connect(config.GetConnectionString("Redis")!));

        services.AddScoped<ICacheService, CacheService>();

        services.AddDefaultAWSOptions(config.GetAWSOptions());
        services.AddAWSService<IAmazonS3>();
        services.AddScoped<IS3Service>(sp =>
            new S3Service(
                sp.GetRequiredService<IAmazonS3>(),
                config["AWS:S3:BucketName"]!));

        return services;
    }
}
