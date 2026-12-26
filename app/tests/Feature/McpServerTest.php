<?php

use App\Mcp\Servers\SocialMediaServer;
use App\Mcp\Tools\PingTool;
use App\Models\User;

it('responds to the ping tool when authenticated', function () {
    $user = User::factory()->create();

    SocialMediaServer::actingAs($user)
        ->tool(PingTool::class)
        ->assertOk()
        ->assertSee('pong');
});

/**
 * Assistants show the title to the person and decide from the hints whether to
 * ask before a call. Claude's directory also refuses tools without them.
 */
it('labels every tool with a title and what it can do', function () {
    $tools = $this->actingAs(User::factory()->create(), 'sanctum')
        ->postJson('/mcp/social-media', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'tools/list',
        ])
        ->assertOk()
        ->json('result.tools');

    $tools = collect($tools)->keyBy('name');
    $where = fn (string $hint) => $tools
        ->filter(fn (array $tool) => $tool['annotations'][$hint] ?? false)
        ->keys()
        ->sort()
        ->values()
        ->all();

    expect($tools)->toHaveCount(22);

    foreach ($tools as $name => $tool) {
        expect($tool['title'])->not->toEndWith('Tool', $name)
            ->and($tool['annotations'])->toHaveKey('openWorldHint')
            ->and(isset($tool['annotations']['readOnlyHint']) || isset($tool['annotations']['destructiveHint']))->toBeTrue($name);
    }

    expect($where('destructiveHint'))->toBe([
        'delete-post-comment-tool',
        'delete-post-tool',
        'delete-slot-tool',
        'set-post-comment-tool',
        'update-post-tool',
    ])->and($where('openWorldHint'))->toBe([
        'create-posts-tool',
        'list-boards-tool',
        'retry-post-tool',
        'set-post-comment-tool',
        'update-post-tool',
    ])->and($tools->keys()->diff($where('readOnlyHint'))->sort()->values()->all())->toBe([
        'create-posts-tool',
        'create-slots-tool',
        'delete-post-comment-tool',
        'delete-post-tool',
        'delete-slot-tool',
        'request-upload-tool',
        'retry-post-tool',
        'set-post-comment-tool',
        'update-post-tool',
    ]);
});

it('tells the assistant how to use the server without naming a tool that is gone', function () {
    $response = $this->actingAs(User::factory()->create(), 'sanctum')
        ->postJson('/mcp/social-media', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'initialize',
            'params' => [
                'protocolVersion' => '2025-06-18',
                'capabilities' => (object) [],
                'clientInfo' => ['name' => 'test', 'version' => '1.0.0'],
            ],
        ])
        ->assertOk();

    expect($response->json('result.serverInfo.name'))->toBe('Zilfu');

    preg_match_all('/[a-z-]+-tool\b/', $response->json('result.instructions'), $named);
    $tools = (new ReflectionClass(SocialMediaServer::class))->getDefaultProperties()['tools'];

    expect($named[0])->not->toBeEmpty()
        ->and(array_diff($named[0], array_map(fn (string $tool) => app($tool)->name(), $tools)))->toBe([]);
});
