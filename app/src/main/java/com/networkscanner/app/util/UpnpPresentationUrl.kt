package com.networkscanner.app.util

import java.net.MalformedURLException
import java.net.URL

/**
 * Reads a UPnP root device's presentationURL — its own web page — out of a device
 * description, as an absolute http(s) URL.
 */
object UpnpPresentationUrl {

    // Greedy, so one match spans from the first <deviceList> to the last </deviceList>
    // and takes nested lists with it.
    private val deviceListRegex = Regex(
        "<deviceList>.*</deviceList>",
        setOf(RegexOption.IGNORE_CASE, RegexOption.DOT_MATCHES_ALL)
    )
    private val urlBaseRegex = Regex("<URLBase>([^<]*)</URLBase>", RegexOption.IGNORE_CASE)
    private val presentationUrlRegex = Regex(
        "<presentationURL>([^<]*)</presentationURL>",
        RegexOption.IGNORE_CASE
    )

    /**
     * The root device's presentationURL from [xml], or null if there is none or it can't be
     * opened in a browser. A relative one resolves against the description's URLBase when
     * it declares one (UPnP 1.0), else against [locationUrl], the description's own address.
     *
     * The spec puts presentationURL last in a device element, after its deviceList, so in
     * a router's description an embedded device's own presentationURL comes first. The
     * embedded devices are cut out before searching so it can't be mistaken for the root's.
     */
    fun from(xml: String, locationUrl: String): String? {
        val rootOnly = deviceListRegex.replace(xml, "")
        val raw = presentationUrlRegex.find(rootOnly)?.groupValues?.get(1)?.trim()
        val base = urlBaseRegex.find(xml)?.groupValues?.get(1)?.trim()
            ?.takeIf { it.isNotEmpty() }
            ?: locationUrl
        return raw?.takeIf { it.isNotEmpty() }?.let { resolve(base, it) }
    }

    /**
     * [presentationUrl] made absolute against [baseUrl]: it may be absolute already or
     * relative ("/" is common). Only http(s) results are kept.
     */
    fun resolve(baseUrl: String, presentationUrl: String): String? =
        try {
            URL(URL(baseUrl), presentationUrl).toString()
                .takeIf { it.startsWith("http://") || it.startsWith("https://") }
        } catch (_: MalformedURLException) {
            null
        }
}
