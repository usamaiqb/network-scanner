package com.networkscanner.app.util

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * Unit tests for [UpnpPresentationUrl], which backs the detail screen's "Web Interface"
 * row. That row used to open the SSDP LOCATION URL, the description XML itself.
 */
class UpnpPresentationUrlTest {

    private val location = "http://192.168.1.1:1900/igd.xml"

    private fun description(rootDevice: String) = """
        <?xml version="1.0"?>
        <root xmlns="urn:schemas-upnp-org:device-1-0">
          <specVersion><major>1</major><minor>0</minor></specVersion>
          <device>
            $rootDevice
          </device>
        </root>
    """.trimIndent()

    @Test
    fun `relative path resolves against the description's address, port included`() {
        val xml = description(
            """
            <deviceType>urn:schemas-upnp-org:device:InternetGatewayDevice:1</deviceType>
            <friendlyName>Archer AX55</friendlyName>
            <presentationURL>/</presentationURL>
            """
        )
        assertEquals("http://192.168.1.1:1900/", UpnpPresentationUrl.from(xml, location))
    }

    @Test
    fun `relative path resolves against URLBase when the description declares one`() {
        val xml = """
            <?xml version="1.0"?>
            <root xmlns="urn:schemas-upnp-org:device-1-0">
              <URLBase>http://192.168.1.1:80/</URLBase>
              <device><presentationURL>admin/index.html</presentationURL></device>
            </root>
        """.trimIndent()
        assertEquals("http://192.168.1.1:80/admin/index.html", UpnpPresentationUrl.from(xml, location))
    }

    @Test
    fun `absolute URL on another port is kept as is`() {
        val xml = description("<presentationURL>http://192.168.1.20:5000/</presentationURL>")
        assertEquals(
            "http://192.168.1.20:5000/",
            UpnpPresentationUrl.from(xml, "http://192.168.1.20:50001/desc/device.xml")
        )
    }

    @Test
    fun `root device's URL wins over an embedded device's that comes first`() {
        // Spec order: an embedded device's presentationURL, inside deviceList, appears
        // before the root's, which is the last element of the root device.
        val xml = description(
            """
            <deviceType>urn:schemas-upnp-org:device:InternetGatewayDevice:1</deviceType>
            <deviceList>
              <device>
                <deviceType>urn:schemas-upnp-org:device:WANDevice:1</deviceType>
                <presentationURL>http://192.168.1.1/wan.html</presentationURL>
                <deviceList>
                  <device><presentationURL>/wanconn.html</presentationURL></device>
                </deviceList>
              </device>
            </deviceList>
            <presentationURL>http://192.168.1.1/</presentationURL>
            """
        )
        assertEquals("http://192.168.1.1/", UpnpPresentationUrl.from(xml, location))
    }

    @Test
    fun `only an embedded device's URL means the root has none`() {
        val xml = description(
            """
            <deviceList>
              <device><presentationURL>/wan.html</presentationURL></device>
            </deviceList>
            """
        )
        assertNull(UpnpPresentationUrl.from(xml, location))
    }

    @Test
    fun `missing or blank presentationURL gives null`() {
        assertNull(UpnpPresentationUrl.from(description("<friendlyName>TV</friendlyName>"), location))
        assertNull(UpnpPresentationUrl.from(description("<presentationURL>  </presentationURL>"), location))
    }

    @Test
    fun `tag name matching ignores case and whitespace around the value`() {
        val xml = description("<PresentationURL>\n  http://192.168.1.31:9197/  \n</PresentationURL>")
        assertEquals("http://192.168.1.31:9197/", UpnpPresentationUrl.from(xml, location))
    }

    @Test
    fun `non-http schemes are dropped`() {
        assertNull(UpnpPresentationUrl.resolve(location, "ftp://192.168.1.1/"))
        assertNull(UpnpPresentationUrl.resolve(location, "javascript:alert(1)"))
    }

    @Test
    fun `malformed location gives null rather than throwing`() {
        assertNull(UpnpPresentationUrl.resolve("not a url", "/"))
    }
}
