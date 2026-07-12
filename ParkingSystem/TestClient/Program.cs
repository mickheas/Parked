using System;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;

class Program {
    static async Task Main() {
        var handler = new HttpClientHandler();
        handler.ServerCertificateCustomValidationCallback = (sender, cert, chain, sslPolicyErrors) => true;
        using var client = new HttpClient(handler);
        var content = new StringContent(\"{\\\"email\\\":\\\"mikyasabebe76@gmail.com\\\",\\\"password\\\":\\\"Admin_Parked123!\\\"}\", Encoding.UTF8, \"application/json\");
        var response = await client.PostAsync(\"https://localhost:7095/api/Auth/login-admin\", content);
        var resBody = await response.Content.ReadAsStringAsync();
        Console.WriteLine($\"Status: {(int)response.StatusCode}\");
        Console.WriteLine($\"Body: {resBody}\");
    }
}
