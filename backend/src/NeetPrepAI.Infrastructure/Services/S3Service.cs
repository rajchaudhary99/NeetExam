using Amazon.S3;
using Amazon.S3.Model;
using NeetPrepAI.Core.Interfaces;

namespace NeetPrepAI.Infrastructure.Services;

public class S3Service(IAmazonS3 s3, string bucketName) : IS3Service
{
    public async Task<string> UploadAsync(Stream stream, string key, string contentType)
    {
        var request = new PutObjectRequest
        {
            BucketName = bucketName,
            Key = key,
            InputStream = stream,
            ContentType = contentType,
            CannedACL = S3CannedACL.Private,
        };
        await s3.PutObjectAsync(request);
        return key;
    }

    public async Task<string> GetPresignedUrlAsync(string key, int expiryMinutes = 60)
    {
        var request = new GetPreSignedUrlRequest
        {
            BucketName = bucketName,
            Key = key,
            Expires = DateTime.UtcNow.AddMinutes(expiryMinutes),
            Verb = HttpVerb.GET,
        };
        return await s3.GetPreSignedURLAsync(request);
    }

    public async Task DeleteAsync(string key)
    {
        await s3.DeleteObjectAsync(bucketName, key);
    }

    public string GenerateKey(string prefix, string fileName)
    {
        var ext = Path.GetExtension(fileName);
        return $"{prefix.TrimEnd('/')}/{Guid.NewGuid()}{ext}";
    }
}
