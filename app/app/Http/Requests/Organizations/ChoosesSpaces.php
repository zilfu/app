<?php

namespace App\Http\Requests\Organizations;

use Illuminate\Validation\Rule;

/**
 * The choice between every space of the organization and only some of them.
 */
trait ChoosesSpaces
{
    /**
     * @return array<string, array<mixed>>
     */
    protected function spaceRules(): array
    {
        return [
            // The spaces to give access to. Null means every space, including
            // ones added later.
            'space_ids' => ['sometimes', 'nullable', 'array', 'min:1'],
            'space_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('spaces', 'id')
                    ->where('organization_id', $this->organization()?->id)
                    ->whereNull('deleted_at'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function spaceMessages(): array
    {
        return [
            'space_ids.min' => 'Choose at least one workspace.',
            'space_ids.*.exists' => 'Choose workspaces of this organization.',
        ];
    }

    /**
     * Get the chosen spaces, or null for every space.
     *
     * @return array<int, int>|null
     */
    public function spaceIds(): ?array
    {
        $ids = $this->validated('space_ids');

        return $ids === null ? null : array_map(intval(...), array_values($ids));
    }
}
