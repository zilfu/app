<?php

namespace App\Services\Bluesky;

use Firebase\JWT\JWT;
use InvalidArgumentException;
use OpenSSLAsymmetricKey;
use RuntimeException;

/**
 * A P-256 private key, which Bluesky wants every sign-in and request signed
 * with.
 *
 * As text it is one line, the base64 of its DER bytes, so it also fits in an
 * env variable.
 */
class SigningKey
{
    private const ALGORITHM = 'ES256';

    private function __construct(private readonly OpenSSLAsymmetricKey $key) {}

    public static function generate(): self
    {
        $key = openssl_pkey_new([
            'private_key_type' => OPENSSL_KEYTYPE_EC,
            'curve_name' => 'prime256v1',
        ]);

        return new self($key ?: throw new RuntimeException('Could not generate a signing key.'));
    }

    /**
     * @throws InvalidArgumentException when the text isn't a P-256 private key
     */
    public static function fromString(string $text): self
    {
        $pem = "-----BEGIN PRIVATE KEY-----\n".chunk_split(trim($text), 64, "\n")."-----END PRIVATE KEY-----\n";
        $key = openssl_pkey_get_private($pem);

        if ($key === false || (openssl_pkey_get_details($key)['ec']['curve_name'] ?? null) !== 'prime256v1') {
            throw new InvalidArgumentException('The signing key must be a P-256 private key, as the base64 of its PKCS#8 DER bytes.');
        }

        return new self($key);
    }

    public function toString(): string
    {
        openssl_pkey_export($this->key, $pem);

        return (string) preg_replace('/-----[A-Z ]+-----|\s/', '', $pem);
    }

    /**
     * Get the public half.
     *
     * @return array{kty: string, crv: string, x: string, y: string}
     */
    public function publicJwk(): array
    {
        $point = openssl_pkey_get_details($this->key)['ec'];

        /**
         * OpenSSL drops leading zeros, but a JWK needs all 32 bytes.
         */
        $coordinate = fn (string $bytes): string => JWT::urlsafeB64Encode(str_pad($bytes, 32, "\0", STR_PAD_LEFT));

        return [
            'kty' => 'EC',
            'crv' => 'P-256',
            'x' => $coordinate($point['x']),
            'y' => $coordinate($point['y']),
        ];
    }

    /**
     * Get the key's id, which is its RFC 7638 thumbprint.
     */
    public function id(): string
    {
        $jwk = $this->publicJwk();
        ksort($jwk);

        return JWT::urlsafeB64Encode(hash('sha256', json_encode($jwk), true));
    }

    /**
     * @param  array<string, mixed>  $claims
     * @param  array<string, mixed>  $header
     */
    public function sign(array $claims, array $header = []): string
    {
        return JWT::encode($claims, $this->key, self::ALGORITHM, head: $header);
    }
}
