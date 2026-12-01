using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MiniErp.Api.Dtos;
using MiniErp.Core.Services;
using MiniErp.Infrastructure.Identity;

namespace MiniErp.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.Admin)]
public class UsersController(UserManager<AppUser> users) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<UserDto>> GetAll()
    {
        var all = await users.Users.OrderBy(u => u.Email).ToListAsync();
        var result = new List<UserDto>();
        foreach (var u in all)
            result.Add(new UserDto(u.Id, u.Email!, u.FullName, (await users.GetRolesAsync(u)).ToList()));
        return result;
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserRequest request)
    {
        if (!Roles.All.Contains(request.Role))
            return BadRequest(new ProblemDetails { Title = "Rol inválido." });

        var user = new AppUser { UserName = request.Email, Email = request.Email, FullName = request.FullName, EmailConfirmed = true };
        var result = await users.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            return BadRequest(new ProblemDetails { Title = string.Join(" ", result.Errors.Select(e => e.Description)) });

        await users.AddToRoleAsync(user, request.Role);
        return CreatedAtAction(nameof(GetAll), new UserDto(user.Id, user.Email, user.FullName, [request.Role]));
    }

    [HttpPut("{id}/role")]
    public async Task<ActionResult<UserDto>> UpdateRole(string id, UpdateUserRoleRequest request)
    {
        if (!Roles.All.Contains(request.Role))
            return BadRequest(new ProblemDetails { Title = "Rol inválido." });

        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();

        if (user.Id == users.GetUserId(User) && request.Role != Roles.Admin)
            return BadRequest(new ProblemDetails { Title = "No podés quitarte el rol de administrador a vos mismo." });

        await users.RemoveFromRolesAsync(user, await users.GetRolesAsync(user));
        await users.AddToRoleAsync(user, request.Role);
        return new UserDto(user.Id, user.Email!, user.FullName, [request.Role]);
    }
}
