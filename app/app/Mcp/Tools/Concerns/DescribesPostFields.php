<?php

namespace App\Mcp\Tools\Concerns;

use App\Http\Requests\Posts\PostFieldRules;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\JsonSchema\Types\Type;

/**
 * The fields of a post, described once for the tools that create and change
 * one.
 */
trait DescribesPostFields
{
    private function mediaSchema(JsonSchema $schema): Type
    {
        return $schema->array()
            ->items($schema->object([
                'url' => $schema->string()->required()->description('URL of a file uploaded to Zilfu, exactly as you were given it.'),
                'type' => $schema->string()->enum(['image', 'video', 'document'])->required()->description('Media type. A document is a PDF.'),
                'name' => $schema->string()->description('Name of the file, if you were given it (max 255 chars).'),
            ]))
            ->description('Files uploaded to Zilfu: images, videos, or one PDF. LinkedIn shows a PDF as a carousel of its pages. No other network takes one, and it must be the only file.');
    }

    private function metadataSchema(JsonSchema $schema): Type
    {
        return $schema->object([
            'topic_tag' => $schema->string()->description('Threads topic tag.'),
            'post_type' => $schema->string()->description('Set to "story" to publish to Instagram or Facebook as a Story, which is gone after 24 hours. A Story takes exactly one image or video (a video up to 60 seconds), shows no text, and cannot have children or a follow-up comment. Leave out for a normal post.'),
            'link' => $schema->string()->description('URL attached to the post. On Google Business Profile, where the button leads.'),
            'privacy_level' => $schema->string()->enum(PostFieldRules::PRIVACY_LEVELS)->description('TikTok audience for the post. Defaults to SELF_ONLY.'),
            'allow_comments' => $schema->boolean(),
            'allow_duet' => $schema->boolean(),
            'allow_stitch' => $schema->boolean(),
            'branded_content' => $schema->boolean(),
            'brand_organic' => $schema->boolean(),
            'board_id' => $schema->string(),
            'title' => $schema->string()->description('Title (max 100 chars). Optional on Pinterest, required on YouTube. On LinkedIn, the title readers see on a PDF: always send one with a PDF. Cannot contain < or >.'),
            'cover_image_url' => $schema->string()->description('Cover image URL.'),
            'privacy_status' => $schema->string()->enum(PostFieldRules::YOUTUBE_PRIVACY_STATUSES)->description('YouTube audience for the video. Defaults to private.'),
            'made_for_kids' => $schema->boolean()->description("YouTube's required child-directed audience declaration. Defaults to false."),
            'category_id' => $schema->string()->description('YouTube numeric category id. Defaults to 22 (People & Blogs).'),
            'call_to_action' => $schema->string()->enum(PostFieldRules::CALLS_TO_ACTION)->description('Button on a Google Business Profile post. Every button except CALL needs a link. CALL dials the number on the profile. Leave out for no button.'),
        ])->description('Per-platform metadata for the parent post.');
    }

    private function childrenSchema(JsonSchema $schema): Type
    {
        $child = $schema->object([
            'content' => $schema->string()->required()->description('Reply content. Per-platform length limit: x 280, threads/pinterest 500, instagram/tiktok 2200, linkedin 3000, google_business 1500, youtube 5000, facebook 63206.'),
            'media' => $this->mediaSchema($schema),
        ]);

        return $schema->array()->items($child)->description('Thread reply posts in order.');
    }
}
